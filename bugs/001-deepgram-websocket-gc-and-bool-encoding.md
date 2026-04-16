# BUG-001: Deepgram WebSocket Closes Immediately After Greeting

**Date:** 2026-04-14
**Status:** Fixed
**Component:** `backend/src/voice/ws_transport.py`
**Symptom:** Agent plays the greeting message, then stops listening entirely. User speech is never transcribed or responded to.

---

## Root Cause (Two Issues)

### 1. Context Manager Garbage Collection

The Deepgram streaming connection was opened like this:

```python
dg_socket = dg_client.listen.v1.connect(...).__enter__()
```

`connect()` returns a `@contextmanager` generator. Calling `.__enter__()` runs the generator to `yield` and returns the socket client — but the generator object itself is a temporary with no reference. Python garbage-collects it, which sends `GeneratorExit` into the generator, triggering cleanup that closes the underlying WebSocket.

**Result:** The Deepgram WebSocket opened and closed within milliseconds. Every subsequent `send_media()` call failed with `ConnectionClosedError: sent 1011 (internal error)`.

**Fix:**

```python
dg_cm = dg_client.listen.v1.connect(...)   # keep generator alive
dg_socket = dg_cm.__enter__()              # enter it
# ... later in finally:
dg_cm.__exit__(None, None, None)           # clean up properly
```

### 2. Boolean Query Parameter Encoding (HTTP 400)

The Deepgram SDK encodes Python `True` as `"True"` in URL query parameters, but Deepgram's API expects lowercase `"true"`. Passing `interim_results=True` produced `?interim_results=True`, which Deepgram rejected with HTTP 400.

**Fix:** Pass boolean params as raw strings via `request_options`:

```python
dg_client.listen.v1.connect(
    model="nova-3",
    encoding="linear16",
    sample_rate=16000,
    channels=1,
    endpointing=300,
    language="en",
    request_options={
        "additional_query_parameters": {
            "interim_results": "true",
            "punctuate": "true",
            "smart_format": "true",
        },
    },
)
```

---

## How It Was Diagnosed

1. Added a wrapper around `start_listening()` with logging — revealed that the listener thread started and exited immediately with `ConnectionClosedError`.
2. Tested Deepgram connection params individually — narrowed HTTP 400 to boolean parameters (`interim_results`, `punctuate`, `smart_format`).
3. Inspected SDK source to find URL construction used `urllib.parse.urlencode()` which encodes Python `True` as `"True"`.

## Affected Versions

- `deepgram-sdk` 6.1.1
- Python 3.13

"use client";

import { Topbar } from "@/components/topbar";
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Clock,
  Bot,
  User,
  Volume2,
} from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";

/* ─── Types ─── */
type Turn = {
  id: number;
  role: "patient" | "assistant" | "system";
  content: string;
  timestamp: Date;
};

type CallState = "idle" | "ringing" | "active" | "ended";

const WS_URL = process.env.NEXT_PUBLIC_VOICE_WS_URL || "ws://localhost:8000/api/voice/ws";
const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

/* ─── Page ─── */
export default function TestCallPage() {
  const [callState, setCallState] = useState<CallState>("idle");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null);

  const turnIdRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const isSpeakingRef = useRef(false);

  // Auto-scroll transcript
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [turns, interimText]);

  // Timer
  useEffect(() => {
    if (callState === "active") {
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState]);

  // Check backend health on mount
  useEffect(() => {
    fetch(WS_URL.replace("ws://", "http://").replace("wss://", "https://").replace("/api/voice/ws", "/health"))
      .then((r) => r.ok ? setBackendConnected(true) : setBackendConnected(false))
      .catch(() => setBackendConnected(false));
  }, []);

  const addTurn = useCallback(
    (role: Turn["role"], content: string) => {
      turnIdRef.current += 1;
      setTurns((prev) => [
        ...prev,
        { id: turnIdRef.current, role, content, timestamp: new Date() },
      ]);
    },
    []
  );

  /* ─── Audio playback (gapless scheduled approach) ─── */
  const nextPlayTimeRef = useRef(0);

  const playAudioChunk = useCallback((pcmData: ArrayBuffer) => {
    if (!playbackContextRef.current || playbackContextRef.current.state === "closed") {
      playbackContextRef.current = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
    }
    const ctx = playbackContextRef.current;

    // Convert s16le PCM to float32
    const int16 = new Int16Array(pcmData);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const buffer = ctx.createBuffer(1, float32.length, OUTPUT_SAMPLE_RATE);
    buffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    // Schedule this chunk right after the previous one ends (gapless)
    const now = ctx.currentTime;
    const startAt = Math.max(now, nextPlayTimeRef.current);
    source.start(startAt);
    nextPlayTimeRef.current = startAt + buffer.duration;

    // Track speaking state
    const endTime = nextPlayTimeRef.current;
    if (!isSpeakingRef.current) {
      isSpeakingRef.current = true;
      setIsSpeaking(true);
    }
    source.onended = () => {
      // Only clear if this was the last scheduled chunk
      if (nextPlayTimeRef.current <= endTime + 0.01) {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
      }
    };
  }, []);

  /* ─── WebSocket connection ─── */
  const connectWebSocket = useCallback(() => {
    return new Promise<WebSocket>((resolve, reject) => {
      const ws = new WebSocket(WS_URL);
      ws.binaryType = "arraybuffer";

      ws.onopen = () => {
        wsRef.current = ws;
        resolve(ws);
      };

      ws.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          // TTS audio chunk — queue for playback
          playAudioChunk(event.data);
        } else {
          // JSON control message
          try {
            const msg = JSON.parse(event.data);
            switch (msg.type) {
              case "started":
                setCallState("active");
                addTurn("system", "Call connected");
                break;
              case "listening":
                setInterimText("");
                setIsSpeaking(false);
                break;
              case "user_speaking":
                setInterimText("Listening...");
                break;
              case "transcript":
                if (msg.is_final && msg.text) {
                  setInterimText("");
                  addTurn("patient", msg.text);
                } else if (msg.text) {
                  setInterimText(msg.text);
                }
                break;
              case "response":
                if (msg.text) {
                  addTurn("assistant", msg.text);
                }
                break;
              case "tts_done":
                // TTS finished — audio queue will drain naturally
                break;
              case "interrupted":
                // User spoke over Clina — stop all pending audio
                if (playbackContextRef.current) {
                  playbackContextRef.current.close();
                  playbackContextRef.current = null;
                  nextPlayTimeRef.current = 0;
                }
                isSpeakingRef.current = false;
                setIsSpeaking(false);
                break;
              case "error":
                addTurn("system", `Error: ${msg.message}`);
                break;
            }
          } catch {
            // Ignore malformed messages
          }
        }
      };

      ws.onerror = () => reject(new Error("WebSocket connection failed"));
      ws.onclose = () => {
        wsRef.current = null;
        setIsListening(false);
      };
    });
  }, [addTurn, playAudioChunk]);

  /* ─── Microphone capture ─── */
  async function startMicCapture(ws: WebSocket) {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    mediaStreamRef.current = stream;

    // Create AudioContext — browser may choose a different sample rate than 16kHz
    const audioCtx = new AudioContext({ sampleRate: INPUT_SAMPLE_RATE });
    audioContextRef.current = audioCtx;
    const actualRate = audioCtx.sampleRate;

    const source = audioCtx.createMediaStreamSource(stream);
    const processor = audioCtx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      if (ws.readyState !== WebSocket.OPEN) return;

      const inputData = e.inputBuffer.getChannelData(0);

      // Downsample if browser AudioContext is not 16kHz
      let samples = inputData;
      if (actualRate !== INPUT_SAMPLE_RATE) {
        const ratio = actualRate / INPUT_SAMPLE_RATE;
        const newLen = Math.floor(inputData.length / ratio);
        const resampled = new Float32Array(newLen);
        for (let i = 0; i < newLen; i++) {
          resampled[i] = inputData[Math.floor(i * ratio)];
        }
        samples = resampled;
      }

      // Convert float32 to s16le
      const int16 = new Int16Array(samples.length);
      for (let i = 0; i < samples.length; i++) {
        const s = Math.max(-1, Math.min(1, samples[i]));
        int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      ws.send(int16.buffer);
    };

    source.connect(processor);
    processor.connect(audioCtx.destination); // Required for ScriptProcessor to fire
    setIsListening(true);
  }

  /* ─── Call controls ─── */
  const startCall = useCallback(async () => {
    setCallState("ringing");
    setTurns([]);
    setElapsed(0);

    try {
      const ws = await connectWebSocket();
      await startMicCapture(ws);
    } catch (err) {
      setCallState("idle");
      alert(
        "Could not connect to the voice server. Make sure the backend is running:\n\n" +
        "cd backend && uvicorn src.main:app --reload --port 8000"
      );
    }
  }, [connectWebSocket]);

  const endCall = useCallback(() => {
    // Send stop signal
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "stop" }));
      wsRef.current.close();
    }
    wsRef.current = null;

    // Stop mic
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    // Reset audio playback state
    nextPlayTimeRef.current = 0;

    setCallState("ended");
    setIsListening(false);
    setIsSpeaking(false);
    addTurn("system", "Call ended");
  }, [addTurn]);

  function formatElapsed(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  return (
    <>
      <Topbar title="Test call" />
      <main className="flex-1 p-8">
        <div className="grid lg:grid-cols-[1fr_320px] gap-6 h-[calc(100vh-8rem)]">
          {/* Main — Transcript */}
          <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting flex flex-col overflow-hidden">
            {/* Call header */}
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`h-10 w-10 rounded-full flex items-center justify-center ${
                    callState === "active"
                      ? "bg-accent-mint-soft"
                      : callState === "ringing"
                      ? "bg-accent-amber-soft"
                      : "bg-neutral-150"
                  }`}
                >
                  <PhoneCall
                    className={`h-5 w-5 ${
                      callState === "active"
                        ? "text-state-success"
                        : callState === "ringing"
                        ? "text-accent-amber"
                        : "text-text-tertiary"
                    }`}
                  />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    {callState === "idle"
                      ? "Ready to test"
                      : callState === "ringing"
                      ? "Connecting..."
                      : callState === "active"
                      ? "Call in progress"
                      : "Call ended"}
                  </p>
                  <p className="text-xs text-text-tertiary">
                    Simulated call to Bright Smile Dental
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {callState === "active" && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-mint-soft">
                    <span className="h-1.5 w-1.5 rounded-full bg-state-success animate-pulse" />
                    <Clock className="h-3 w-3 text-state-success" />
                    <span className="text-xs font-medium text-state-success">
                      {formatElapsed(elapsed)}
                    </span>
                  </div>
                )}
                {isListening && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-coral-soft">
                    <Mic className="h-3 w-3 text-accent-coral" />
                    <span className="text-xs font-medium text-accent-coral">
                      Listening
                    </span>
                  </div>
                )}
                {isSpeaking && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue-soft">
                    <Volume2 className="h-3 w-3 text-accent-blue" />
                    <span className="text-xs font-medium text-accent-blue">
                      Speaking
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Transcript area */}
            <div
              ref={transcriptRef}
              className="flex-1 overflow-y-auto px-6 py-4 space-y-4"
            >
              {callState === "idle" && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="h-16 w-16 rounded-full bg-accent-blue-soft flex items-center justify-center mb-4">
                    <Mic className="h-7 w-7 text-accent-blue" />
                  </div>
                  <p className="text-lg font-semibold text-text-primary">
                    Test your AI receptionist
                  </p>
                  <p className="text-sm text-text-secondary mt-1 max-w-sm">
                    Start a simulated call and speak naturally. Audio is processed
                    by Deepgram (STT) and ElevenLabs (TTS) for natural conversation.
                  </p>
                  {backendConnected === false && (
                    <div className="mt-4 rounded-xl bg-accent-amber-soft border border-accent-amber/20 px-4 py-3 text-sm text-accent-amber max-w-md">
                      <p className="font-medium">Backend not running</p>
                      <p className="text-xs mt-1 opacity-80">
                        Start the backend server first:{" "}
                        <code className="bg-white/50 rounded px-1">
                          cd backend && uvicorn src.main:app --reload --port 8000
                        </code>
                      </p>
                    </div>
                  )}
                  {backendConnected === true && (
                    <div className="mt-4 flex items-center gap-2 text-xs text-state-success">
                      <span className="h-1.5 w-1.5 rounded-full bg-state-success" />
                      Voice server connected
                    </div>
                  )}
                  <button
                    onClick={startCall}
                    disabled={backendConnected === false}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-3 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors shadow-raised disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <PhoneCall className="h-4 w-4" />
                    Start test call
                  </button>
                </div>
              )}

              {callState === "ringing" && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="h-16 w-16 rounded-full bg-accent-amber-soft flex items-center justify-center mb-4 animate-pulse">
                    <PhoneCall className="h-7 w-7 text-accent-amber" />
                  </div>
                  <p className="text-lg font-semibold text-text-primary">
                    Connecting to voice server...
                  </p>
                  <p className="text-sm text-text-tertiary mt-1">
                    Setting up Deepgram STT + ElevenLabs TTS
                  </p>
                </div>
              )}

              {(callState === "active" || callState === "ended") &&
                turns.map((turn) => (
                  <div
                    key={turn.id}
                    className={`flex gap-3 ${
                      turn.role === "system" ? "justify-center" : ""
                    }`}
                  >
                    {turn.role === "system" ? (
                      <p className="text-xs text-text-tertiary bg-neutral-100 rounded-full px-3 py-1">
                        {turn.content} ·{" "}
                        {turn.timestamp.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </p>
                    ) : (
                      <>
                        <div
                          className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            turn.role === "assistant"
                              ? "bg-accent-blue-soft"
                              : "bg-accent-lavender-soft"
                          }`}
                        >
                          {turn.role === "assistant" ? (
                            <Bot className="h-4 w-4 text-accent-blue" />
                          ) : (
                            <User className="h-4 w-4 text-accent-lavender" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-xs font-semibold text-text-primary">
                              {turn.role === "assistant" ? "Clina" : "You (Patient)"}
                            </span>
                            <span className="text-[10px] text-text-tertiary">
                              {turn.timestamp.toLocaleTimeString("en-US", {
                                hour: "numeric",
                                minute: "2-digit",
                                second: "2-digit",
                              })}
                            </span>
                          </div>
                          <p
                            className={`text-sm leading-relaxed ${
                              turn.role === "assistant"
                                ? "text-text-primary"
                                : "text-text-secondary"
                            }`}
                          >
                            {turn.content}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                ))}

              {/* Interim text */}
              {interimText && (
                <div className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-accent-lavender-soft flex items-center justify-center shrink-0 mt-0.5">
                    <User className="h-4 w-4 text-accent-lavender" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-text-primary">
                        You (Patient)
                      </span>
                    </div>
                    <p className="text-sm text-text-tertiary italic">
                      {interimText}...
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Call controls */}
            {callState === "active" && (
              <div className="px-6 py-4 border-t border-neutral-100 flex items-center justify-center gap-4">
                <button
                  onClick={() => {
                    if (isListening && processorRef.current) {
                      processorRef.current.disconnect();
                      setIsListening(false);
                    } else if (!isListening && processorRef.current && audioContextRef.current) {
                      const source = audioContextRef.current.createMediaStreamSource(
                        mediaStreamRef.current!
                      );
                      source.connect(processorRef.current);
                      processorRef.current.connect(audioContextRef.current.destination);
                      setIsListening(true);
                    }
                  }}
                  className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors ${
                    isListening
                      ? "bg-state-success text-white"
                      : "bg-neutral-150 text-state-error hover:bg-neutral-200"
                  }`}
                  title={isListening ? "Mic active — click to mute" : "Mic muted — click to unmute"}
                >
                  {isListening ? (
                    <Mic className="h-5 w-5" />
                  ) : (
                    <MicOff className="h-5 w-5" />
                  )}
                </button>
                <button
                  onClick={endCall}
                  className="h-12 w-12 rounded-full bg-state-error text-white flex items-center justify-center hover:bg-state-error/90 transition-colors"
                >
                  <PhoneOff className="h-5 w-5" />
                </button>
              </div>
            )}

            {callState === "ended" && (
              <div className="px-6 py-4 border-t border-neutral-100 flex items-center justify-center">
                <button
                  onClick={() => {
                    setCallState("idle");
                    setTurns([]);
                    setElapsed(0);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors"
                >
                  <PhoneCall className="h-4 w-4" />
                  Start new call
                </button>
              </div>
            )}
          </div>

          {/* Right sidebar — Call info */}
          <div className="space-y-5">
            {/* Call details */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-5 shadow-resting">
              <h3 className="text-sm font-semibold text-text-primary mb-3">
                Call details
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-tertiary">Status</span>
                  <span
                    className={`font-medium capitalize ${
                      callState === "active"
                        ? "text-state-success"
                        : callState === "ringing"
                        ? "text-accent-amber"
                        : "text-text-secondary"
                    }`}
                  >
                    {callState}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-tertiary">Duration</span>
                  <span className="font-medium text-text-primary">
                    {formatElapsed(elapsed)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-tertiary">Turns</span>
                  <span className="font-medium text-text-primary">
                    {turns.filter((t) => t.role !== "system").length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-tertiary">STT</span>
                  <span className="font-medium text-accent-blue">Deepgram Nova-3</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-tertiary">TTS</span>
                  <span className="font-medium text-accent-lavender">ElevenLabs Jessica</span>
                </div>
              </div>
            </div>

            {/* Detected intents */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-5 shadow-resting">
              <h3 className="text-sm font-semibold text-text-primary mb-3">
                Detected intents
              </h3>
              <div className="space-y-2">
                {turns
                  .filter((t) => t.role === "patient")
                  .map((t) => {
                    const lower = t.content.toLowerCase();
                    let intent = "General inquiry";
                    let bg = "bg-neutral-150";
                    let fg = "text-text-secondary";
                    if (lower.includes("appointment") || lower.includes("schedule") || lower.includes("book") || lower.includes("cleaning") || lower.includes("check up") || lower.includes("visit")) {
                      intent = "Schedule appointment";
                      bg = "bg-accent-blue-soft";
                      fg = "text-accent-blue";
                    } else if (lower.includes("cancel") || lower.includes("reschedule")) {
                      intent = "Cancel / reschedule";
                      bg = "bg-accent-amber-soft";
                      fg = "text-accent-amber";
                    } else if (lower.includes("insurance") || lower.includes("coverage") || lower.includes("aetna") || lower.includes("blue cross") || lower.includes("cigna") || lower.includes("delta") || lower.includes("metlife") || lower.includes("united")) {
                      intent = "Insurance question";
                      bg = "bg-accent-lavender-soft";
                      fg = "text-accent-lavender";
                    } else if (lower.includes("hours") || lower.includes("open") || lower.includes("close") || lower.includes("weekend") || lower.includes("saturday") || lower.includes("sunday")) {
                      intent = "Office hours";
                      bg = "bg-accent-cyan-soft";
                      fg = "text-accent-cyan";
                    } else if (lower.includes("transfer") || lower.includes("person") || lower.includes("human") || lower.includes("receptionist") || lower.includes("front desk")) {
                      intent = "Transfer to staff";
                      bg = "bg-accent-coral-soft";
                      fg = "text-accent-coral";
                    } else if (lower.includes("where") || lower.includes("address") || lower.includes("location") || lower.includes("parking") || lower.includes("directions")) {
                      intent = "Location";
                      bg = "bg-accent-mint-soft";
                      fg = "text-accent-mint";
                    } else if (lower.includes("pain") || lower.includes("hurts") || lower.includes("toothache") || lower.includes("emergency") || lower.includes("broken") || lower.includes("swollen")) {
                      intent = "Urgent / pain";
                      bg = "bg-accent-coral-soft";
                      fg = "text-accent-coral";
                    } else if (lower.includes("cost") || lower.includes("price") || lower.includes("how much") || lower.includes("payment") || lower.includes("fee")) {
                      intent = "Pricing";
                      bg = "bg-accent-amber-soft";
                      fg = "text-accent-amber";
                    } else if (lower.includes("service") || lower.includes("offer") || lower.includes("whitening") || lower.includes("invisalign") || lower.includes("braces") || lower.includes("crown") || lower.includes("implant")) {
                      intent = "Services";
                      bg = "bg-accent-lavender-soft";
                      fg = "text-accent-lavender";
                    } else if (lower.includes("doctor") || lower.includes("dentist") || lower.includes("provider") || lower.includes("dr.")) {
                      intent = "Provider info";
                      bg = "bg-accent-blue-soft";
                      fg = "text-accent-blue";
                    }
                    return (
                      <div
                        key={t.id}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${bg} ${fg}`}
                      >
                        {intent}
                      </div>
                    );
                  })}
                {turns.filter((t) => t.role === "patient").length === 0 && (
                  <p className="text-xs text-text-tertiary">
                    Intents will appear here as you speak.
                  </p>
                )}
              </div>
            </div>

            {/* Tips */}
            <div className="rounded-2xl bg-gradient-to-br from-accent-lavender-soft via-white to-accent-cyan-soft p-5 shadow-resting">
              <h3 className="text-sm font-semibold text-text-primary mb-2">
                Try saying
              </h3>
              <ul className="space-y-1.5 text-xs text-text-secondary">
                <li>&ldquo;I&apos;d like to schedule an appointment&rdquo;</li>
                <li>&ldquo;Do you accept Blue Cross insurance?&rdquo;</li>
                <li>&ldquo;What are your office hours?&rdquo;</li>
                <li>&ldquo;I need to cancel my appointment&rdquo;</li>
                <li>&ldquo;Can I speak to a real person?&rdquo;</li>
                <li>&ldquo;Where are you located?&rdquo;</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

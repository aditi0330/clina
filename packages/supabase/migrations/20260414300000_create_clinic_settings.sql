-- Clinic settings for the AI receptionist.
-- Uses a single-row config pattern with a JSONB column for flexibility.
-- One row per clinic (multi-clinic ready). For now, one default row.

create table public.clinic_settings (
  id          uuid primary key default gen_random_uuid(),
  clinic_name text not null,
  settings    jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.clinic_settings enable row level security;
create policy "dev_all_clinic_settings" on public.clinic_settings for all using (true);

-- Seed with Bright Smile Dental defaults
insert into public.clinic_settings (clinic_name, settings) values (
  'Bright Smile Dental',
  '{"general":{"clinic_name":"Bright Smile Dental","specialty":"Dental","phone":"(512) 555-0100","timezone":"America/Chicago","address":"456 Health Center Drive, Suite 200, Austin, TX 78701"},"providers":[{"name":"Dr. Sarah Smith","specialty":"General Dentistry","days":"Mon-Fri"},{"name":"Dr. Michael Chen","specialty":"Orthodontics","days":"Mon, Wed, Fri"},{"name":"Dr. Lisa Patel","specialty":"Pediatric Dentistry","days":"Tue, Thu"}],"hours":{"monday":{"open":"8:00 AM","close":"5:00 PM","enabled":true},"tuesday":{"open":"8:00 AM","close":"5:00 PM","enabled":true},"wednesday":{"open":"8:00 AM","close":"5:00 PM","enabled":true},"thursday":{"open":"8:00 AM","close":"5:00 PM","enabled":true},"friday":{"open":"8:00 AM","close":"5:00 PM","enabled":true},"saturday":{"open":"9:00 AM","close":"1:00 PM","enabled":true},"sunday":{"open":"","close":"","enabled":false}},"insurance":["Aetna","Blue Cross Blue Shield","Cigna","Delta Dental","MetLife","United Healthcare","Guardian","Humana"],"voice":{"voice_name":"Jessica (Female, Warm)","greeting":"Thank you for calling Bright Smile Dental. How can I help you today?","after_hours_message":"Thank you for calling Bright Smile Dental. We are currently closed. I can help you schedule an appointment, answer questions, or take a message for our team.","language":"English"},"scheduling":{"new_patient_duration":"60 minutes","returning_patient_duration":"30 minutes","min_lead_time":"2 hours","max_advance_booking":"12 weeks","buffer_time":"10 minutes"}}'
);

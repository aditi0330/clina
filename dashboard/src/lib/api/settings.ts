import { apiFetch } from "./client";

export type DayHours = {
  open: string;
  close: string;
  enabled: boolean;
};

export type Provider = {
  name: string;
  specialty: string;
  days: string;
};

export type GeneralSettings = {
  clinic_name: string;
  specialty: string;
  phone: string;
  timezone: string;
  address: string;
};

export type HoursSettings = {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
};

export type VoiceSettings = {
  voice_name: string;
  greeting: string;
  after_hours_message: string;
  language: string;
};

export type SchedulingSettings = {
  new_patient_duration: string;
  returning_patient_duration: string;
  min_lead_time: string;
  max_advance_booking: string;
  buffer_time: string;
};

export type ClinicSettingsData = {
  general: GeneralSettings;
  providers: Provider[];
  hours: HoursSettings;
  insurance: string[];
  voice: VoiceSettings;
  scheduling: SchedulingSettings;
};

export type ClinicSettingsRecord = {
  id: string;
  clinic_name: string;
  settings: ClinicSettingsData;
  created_at: string;
  updated_at: string;
};

export async function fetchSettings(): Promise<{ data: ClinicSettingsRecord }> {
  return apiFetch("/api/v1/settings/");
}

export async function updateSettings(
  data: ClinicSettingsData
): Promise<{ data: ClinicSettingsRecord }> {
  return apiFetch("/api/v1/settings/", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

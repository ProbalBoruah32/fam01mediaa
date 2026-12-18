import {
  WorkerHealthStatus,
  GeneratorSettingsConfig,
  AIVideoJob,
  LongCatSettings,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

export async function getWorkerHealth(): Promise<WorkerHealthStatus> {
  const res = await fetch(`${BASE_URL}/api/ai-video/health`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to check worker health");
  return res.json();
}

export async function getGeneratorSettings(): Promise<GeneratorSettingsConfig> {
  const res = await fetch(`${BASE_URL}/api/ai-video/settings`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch generator settings");
  return res.json();
}

export async function uploadReferenceImage(file: File): Promise<{
  filename: string;
  media_url: string;
  width: number;
  height: number;
}> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${BASE_URL}/api/ai-video/upload/image`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to upload reference image");
  }
  return res.json();
}

export async function uploadSpeechAudio(file: File): Promise<{
  filename: string;
  media_url: string;
  duration_sec: number;
}> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${BASE_URL}/api/ai-video/upload/audio`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to upload audio file");
  }
  return res.json();
}

export async function previewTTS(text: string, voice_id: string): Promise<{
  audio_url: string;
  filename: string;
  duration_sec: number;
}> {
  const res = await fetch(`${BASE_URL}/api/ai-video/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to generate TTS preview");
  }
  return res.json();
}

export async function startAvatarGeneration(payload: {
  title: string;
  image_filename: string;
  audio_mode: "tts" | "audio_upload";
  script_text?: string;
  voice_id?: string;
  audio_filename?: string;
  settings: LongCatSettings;
}): Promise<AIVideoJob> {
  const res = await fetch(`${BASE_URL}/api/ai-video/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to initiate avatar generation");
  }
  return res.json();
}

export async function getJobStatus(job_id: string): Promise<AIVideoJob> {
  const res = await fetch(`${BASE_URL}/api/ai-video/jobs/${job_id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch job status");
  return res.json();
}

export async function cancelJob(job_id: string): Promise<void> {
  await fetch(`${BASE_URL}/api/ai-video/jobs/${job_id}/cancel`, { method: "POST" });
}

export async function getGenerationHistory(): Promise<AIVideoJob[]> {
  const res = await fetch(`${BASE_URL}/api/ai-video/history`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch generation history");
  return res.json();
}

export async function deleteGeneration(job_id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/ai-video/history/${job_id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete generation record");
}

export async function saveToAssetLibrary(job_id: string): Promise<{
  success: boolean;
  asset_id: string;
  name: string;
  media_url: string;
  thumbnail_url?: string;
  message: string;
}> {
  const res = await fetch(`${BASE_URL}/api/ai-video/jobs/${job_id}/save-to-assets`, { method: "POST" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to save video to Asset Library");
  }
  return res.json();
}

export interface LongCatSettings {
  resolution: "512x512" | "720x1280" | "1080x1920" | "1280x720" | "1920x1080";
  width: number;
  height: number;
  fps: number;
  num_frames: number;
  sampling_steps: number;
  overlap_frames: number;
  audio_scale: number;
  audio_cfg: number;
  attention_mode: "sdpa" | "sageattention" | "flashattention";
  block_swap: number;
  output_format: "mp4" | "webm";
}

export interface WorkerHealthStatus {
  is_online: boolean;
  worker_url: string;
  gpu_device_name?: string;
  vram_free_gb?: number;
  vram_total_gb?: number;
  installed_nodes: string[];
  models_found: string[];
  message: string;
}

export interface AIVideoJob {
  job_id: string;
  title: string;
  status: "pending" | "processing" | "completed" | "failed" | "cancelled";
  progress: number;
  step_message: string;
  model_name: string;
  reference_image_url?: string;
  audio_mode: "tts" | "audio_upload";
  script_text?: string;
  voice_id?: string;
  audio_url?: string;
  settings: Record<string, any>;
  output_video_url?: string;
  output_thumbnail_url?: string;
  duration_sec: number;
  width: number;
  height: number;
  error_message?: string;
  saved_asset_id?: string;
  created_at: string;
  completed_at?: string;
}

export interface VoiceOption {
  id: string;
  name: string;
  lang: string;
  gender: string;
}

export interface ResolutionOption {
  id: string;
  name: string;
  width: number;
  height: number;
}

export interface GeneratorSettingsConfig {
  model_name: string;
  available_resolutions: ResolutionOption[];
  available_voices: VoiceOption[];
  default_settings: LongCatSettings;
}

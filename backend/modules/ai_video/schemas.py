"""
FAMONEMEDIA AI Video Generate - Pydantic Schemas
Defines request, response, job state, and LongCat Avatar configuration models.
"""

from __future__ import annotations
from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field
from datetime import datetime


class LongCatSettings(BaseModel):
    resolution: Literal["512x512", "720x1280", "1080x1920", "1280x720", "1920x1080"] = "720x1280"
    width: int = 720
    height: int = 1280
    fps: int = 25
    num_frames: int = 75           # 3 seconds @ 25fps default
    sampling_steps: int = 20       # 20 steps for balanced speed & quality (8-12 for distilled)
    overlap_frames: int = 8        # Windowed blending overlap for long sequence stability
    audio_scale: float = 3.5       # Audio conditioning guidance weight (1.0 to 10.0)
    audio_cfg: float = 3.5         # Classifier-free guidance for lip/expression sync
    attention_mode: Literal["sdpa", "sageattention", "flashattention"] = "sdpa" # SDPA safe fallback
    block_swap: int = 12           # Offload 12 transformer blocks to RAM (runs smoothly on 16GB/24GB GPUs)
    output_format: Literal["mp4", "webm"] = "mp4"


class AIVideoGenerateRequest(BaseModel):
    title: str = "My Talking Avatar"
    image_filename: Optional[str] = None
    audio_mode: Literal["tts", "audio_upload"] = "tts"
    script_text: Optional[str] = None
    voice_id: Optional[str] = "en-US-GuyNeural"
    audio_filename: Optional[str] = None
    settings: LongCatSettings = Field(default_factory=LongCatSettings)


class TTSPreviewRequest(BaseModel):
    text: str
    voice_id: str = "en-US-GuyNeural"


class TTSPreviewResponse(BaseModel):
    audio_url: str
    filename: str
    duration_sec: float
    message: str = "Audio generated successfully"


class WorkerHealthStatus(BaseModel):
    is_online: bool
    worker_url: str
    gpu_device_name: Optional[str] = None
    vram_free_gb: Optional[float] = None
    vram_total_gb: Optional[float] = None
    installed_nodes: List[str] = Field(default_factory=list)
    models_found: List[str] = Field(default_factory=list)
    message: str = "Worker status ready"


class AIVideoJobResponse(BaseModel):
    job_id: str
    title: str
    status: Literal["pending", "processing", "completed", "failed", "cancelled"]
    progress: int
    step_message: str
    model_name: str
    reference_image_url: Optional[str] = None
    audio_mode: str
    script_text: Optional[str] = None
    voice_id: Optional[str] = None
    audio_url: Optional[str] = None
    settings: Dict[str, Any] = Field(default_factory=dict)
    output_video_url: Optional[str] = None
    output_thumbnail_url: Optional[str] = None
    duration_sec: float = 0.0
    width: int = 720
    height: int = 1280
    error_message: Optional[str] = None
    saved_asset_id: Optional[str] = None
    created_at: str
    completed_at: Optional[str] = None


class SaveToAssetsResponse(BaseModel):
    success: bool
    asset_id: str
    name: str
    media_url: str
    thumbnail_url: Optional[str] = None
    message: str

"""
FAMONEMEDIA AI Video Generate - Storage Manager
Manages local persistence for reference avatars, audio tracks, and generated video outputs.
"""

from __future__ import annotations
import os
import shutil
import uuid
import subprocess
from pathlib import Path
from typing import Tuple, Optional, Dict, Any
from PIL import Image

from backend.app.config import settings

AI_VIDEO_DIR = settings.STORAGE_DIR / "ai_video"
UPLOADS_DIR = AI_VIDEO_DIR / "uploads"
IMAGES_DIR = UPLOADS_DIR / "images"
AUDIO_DIR = UPLOADS_DIR / "audio"
OUTPUTS_DIR = AI_VIDEO_DIR / "outputs"
VIDEOS_DIR = OUTPUTS_DIR / "videos"
THUMBS_DIR = OUTPUTS_DIR / "thumbnails"

# Ensure all subdirectories exist
for d in [AI_VIDEO_DIR, UPLOADS_DIR, IMAGES_DIR, AUDIO_DIR, OUTPUTS_DIR, VIDEOS_DIR, THUMBS_DIR]:
    d.mkdir(parents=True, exist_ok=True)


def validate_and_save_image(src_file, filename: str) -> Tuple[Path, str, int, int]:
    """
    Validates that file is a valid PNG/JPEG/WEBP image, verifies dimensions,
    saves to IMAGES_DIR, and returns (file_path, url, width, height).
    """
    ext = Path(filename).suffix.lower()
    if ext not in [".png", ".jpg", ".jpeg", ".webp"]:
        raise ValueError(f"Unsupported image format '{ext}'. Allowed: .png, .jpg, .jpeg, .webp")

    unique_id = uuid.uuid4().hex[:10]
    safe_name = f"avatar_{unique_id}{ext}"
    dest_path = IMAGES_DIR / safe_name

    with open(dest_path, "wb") as f:
        shutil.copyfileobj(src_file, f)

    # Verify image with PIL
    try:
        with Image.open(dest_path) as img:
            width, height = img.size
            if width < 128 or height < 128:
                dest_path.unlink(missing_ok=True)
                raise ValueError("Image dimensions too small. Minimum resolution is 128x128.")
            if width > 4096 or height > 4096:
                # Downscale if excessively large
                img.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
                img.save(dest_path)
                width, height = img.size
    except Exception as e:
        dest_path.unlink(missing_ok=True)
        raise ValueError(f"Invalid image file: {e}")

    media_url = f"/api/ai-video/media/images/{safe_name}"
    return dest_path, media_url, width, height


def validate_and_save_audio(src_file, filename: str) -> Tuple[Path, str, float]:
    """
    Saves and validates audio file (.wav, .mp3, .m4a), extracts duration using ffprobe.
    """
    ext = Path(filename).suffix.lower()
    if ext not in [".wav", ".mp3", ".m4a", ".aac", ".ogg"]:
        raise ValueError(f"Unsupported audio format '{ext}'. Allowed: .wav, .mp3, .m4a, .aac")

    unique_id = uuid.uuid4().hex[:10]
    safe_name = f"audio_{unique_id}{ext}"
    dest_path = AUDIO_DIR / safe_name

    with open(dest_path, "wb") as f:
        shutil.copyfileobj(src_file, f)

    # Calculate audio duration via ffprobe
    duration = 5.0
    try:
        cmd = [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(dest_path)
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=True)
        duration = float(res.stdout.strip() or 5.0)
    except Exception as e:
        print(f"[Storage] FFprobe audio duration check note: {e}")

    media_url = f"/api/ai-video/media/audio/{safe_name}"
    return dest_path, media_url, duration


def generate_video_poster(video_path: Path) -> Optional[Tuple[Path, str]]:
    """Generates a poster JPEG thumbnail from the first second of the video."""
    if not video_path.exists():
        return None

    thumb_name = f"{video_path.stem}_thumb.jpg"
    thumb_path = THUMBS_DIR / thumb_name

    try:
        cmd = [
            "ffmpeg", "-y",
            "-ss", "00:00:00.5",
            "-i", str(video_path),
            "-vframes", "1",
            "-vf", "scale=480:-1",
            "-q:v", "2",
            str(thumb_path)
        ]
        subprocess.run(cmd, capture_output=True, check=True)
        if thumb_path.exists():
            return thumb_path, f"/api/ai-video/media/thumbnails/{thumb_name}"
    except Exception as e:
        print(f"[Storage] Video poster generation note: {e}")

    return None

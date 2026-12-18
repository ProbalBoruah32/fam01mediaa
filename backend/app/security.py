"""
FAMONEMEDIA Security & Media Validation Utilities
Provides:
- Path-traversal-safe path resolution inside approved storage roots
- Chunked server-side upload persistence with strict byte size limits
- Content/magic-byte & decoder verification for video, audio, and image uploads
- Compressed JPEG thumbnail generation for image and video assets
"""

from __future__ import annotations
import json
import re
import subprocess
from pathlib import Path
from typing import Iterable, Optional, Set, Tuple
from fastapi import HTTPException, UploadFile, status
from PIL import Image

from backend.app.config import settings

VIDEO_EXTENSIONS: Set[str] = {".mp4", ".mov", ".mkv", ".avi", ".webm"}
AUDIO_EXTENSIONS: Set[str] = {".wav", ".mp3", ".m4a", ".aac", ".ogg", ".flac"}
RASTER_IMAGE_EXTENSIONS: Set[str] = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".tif", ".tiff", ".ico"}
ALL_IMAGE_EXTENSIONS: Set[str] = RASTER_IMAGE_EXTENSIONS | {".psd", ".svg"}

_SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9._-]+$")


def sanitize_filename(raw_name: Optional[str], fallback: str = "upload") -> str:
    """Return a clean basename stripped of any directory components."""
    base = Path(raw_name or fallback).name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    return cleaned or fallback


def safe_resolve_under(base_dir: Path, *segments: str) -> Path:
    """
    Resolve path segments strictly underneath base_dir.
    Rejects path traversal ('..', absolute paths, null bytes, or symlink escapes).
    """
    base_resolved = base_dir.resolve()
    current = base_resolved
    for seg in segments:
        if not seg or "\x00" in seg or "/" in seg or "\\" in seg or seg in {".", ".."}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid media or project identifier.",
            )
        current = current / seg

    resolved = current.resolve()
    if resolved != base_resolved and not resolved.is_relative_to(base_resolved):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access outside approved storage root is forbidden.",
        )
    return resolved


def resolve_approved_path(candidate_path: str | Path, approved_roots: Optional[Iterable[Path]] = None) -> Path:
    """
    Verify an existing path stored in project/asset metadata resolves strictly
    within approved storage or output roots.
    """
    roots = list(approved_roots) if approved_roots is not None else [
        settings.STORAGE_DIR,
        settings.OUTPUTS_DIR,
    ]
    resolved = Path(candidate_path).resolve()
    for root in roots:
        root_resolved = root.resolve()
        if resolved == root_resolved or resolved.is_relative_to(root_resolved):
            return resolved
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Media file resides outside approved storage roots.",
    )


async def save_upload_with_limit(
    upload_file: UploadFile,
    dest_path: Path,
    max_bytes: int,
    chunk_size: int = 1024 * 1024,
) -> int:
    """
    Stream UploadFile to dest_path enforcing max_bytes on the server.
    Deletes partial file and raises HTTP 413 if limit is exceeded or HTTP 400 if empty.
    """
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    total = 0
    try:
        with open(dest_path, "wb") as out:
            while True:
                chunk = await upload_file.read(chunk_size)
                if not chunk:
                    break
                total += len(chunk)
                if total > max_bytes:
                    out.close()
                    dest_path.unlink(missing_ok=True)
                    max_mb = round(max_bytes / (1024 * 1024), 1)
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Uploaded file exceeds the {max_mb} MB server limit.",
                    )
                out.write(chunk)
    except HTTPException:
        raise
    except Exception as exc:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save uploaded file: {exc}",
        )
    finally:
        await upload_file.close()

    if total == 0:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    return total


def _read_header(file_path: Path, num_bytes: int = 64) -> bytes:
    with open(file_path, "rb") as f:
        return f.read(num_bytes)


def _has_video_magic(header: bytes, ext: str) -> bool:
    if len(header) < 8:
        return False
    # ISO Base Media (MP4 / MOV / M4V)
    if ext in {".mp4", ".mov"}:
        return b"ftyp" in header[:16] or header[4:8] in {b"moov", b"mdat", b"wide", b"free", b"skip"}
    # EBML (MKV / WEBM)
    if ext in {".mkv", ".webm"}:
        return header.startswith(b"\x1a\x45\xdf\xa3")
    # RIFF AVI
    if ext == ".avi":
        return header.startswith(b"RIFF") and header[8:12] == b"AVI "
    return False


def _has_audio_magic(header: bytes, ext: str) -> bool:
    if len(header) < 4:
        return False
    if ext == ".wav":
        return header.startswith(b"RIFF") and header[8:12] == b"WAVE"
    if ext == ".mp3":
        return header.startswith(b"ID3") or (header[0] == 0xFF and (header[1] & 0xE0) == 0xE0)
    if ext == ".ogg":
        return header.startswith(b"OggS")
    if ext == ".flac":
        return header.startswith(b"fLaC")
    if ext == ".m4a":
        return b"ftyp" in header[:16]
    if ext == ".aac":
        return (header[0] == 0xFF and (header[1] & 0xF0) == 0xF0) or header.startswith(b"ADIF")
    return False


def verify_image_file(file_path: Path, ext: str, allow_psd_svg: bool = False) -> Tuple[Optional[int], Optional[int]]:
    """
    Verify actual file contents match a valid image (beyond filename extension).
    Returns (width, height) when available.
    """
    allowed = ALL_IMAGE_EXTENSIONS if allow_psd_svg else RASTER_IMAGE_EXTENSIONS
    if ext not in allowed:
        raise ValueError(f"Unsupported image extension '{ext}'.")

    header = _read_header(file_path, 4096)
    if ext == ".psd":
        if not header.startswith(b"8BPS"):
            raise ValueError("File contents do not match a valid PSD image.")
        return None, None

    if ext == ".svg":
        text = header.decode("utf-8", errors="ignore").lower()
        if "<svg" not in text:
            raise ValueError("File contents do not match a valid SVG document.")
        if "<script" in text:
            raise ValueError("SVG containing script tags is not allowed.")
        return None, None

    try:
        with Image.open(file_path) as img:
            img.verify()
        with Image.open(file_path) as img:
            fmt = (img.format or "").upper()
            expected_formats = {
                ".png": {"PNG"},
                ".jpg": {"JPEG", "MPO"},
                ".jpeg": {"JPEG", "MPO"},
                ".webp": {"WEBP"},
                ".bmp": {"BMP"},
                ".gif": {"GIF"},
                ".tif": {"TIFF"},
                ".tiff": {"TIFF"},
                ".ico": {"ICO"},
            }
            if fmt not in expected_formats.get(ext, set()):
                raise ValueError(f"Image content format '{fmt}' does not match extension '{ext}'.")
            return img.size
    except HTTPException:
        raise
    except Exception as exc:
        raise ValueError(f"Invalid or corrupted image content: {exc}") from exc


def verify_video_file(file_path: Path, ext: str) -> None:
    """Verify video container magic bytes and confirm a playable video stream via ffprobe or OpenCV."""
    if ext not in VIDEO_EXTENSIONS:
        raise ValueError(f"Unsupported video extension '{ext}'.")

    header = _read_header(file_path, 64)
    if not _has_video_magic(header, ext):
        raise ValueError(f"File contents do not match a valid '{ext}' video container.")

    try:
        cmd = [
            "ffprobe",
            "-v", "error",
            "-print_format", "json",
            "-show_streams",
            str(file_path),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=True, timeout=15)
        data = json.loads(res.stdout or "{}")
        video_streams = [s for s in data.get("streams", []) if s.get("codec_type") == "video"]
        if not video_streams:
            raise ValueError("Container does not contain a video stream.")
        w = int(video_streams[0].get("width") or 0)
        h = int(video_streams[0].get("height") or 0)
        if w <= 0 or h <= 0:
            raise ValueError("Video stream has invalid dimensions.")
        return
    except FileNotFoundError:
        # ffprobe binary not installed; fall back to OpenCV verification
        pass
    except subprocess.CalledProcessError as exc:
        raise ValueError(f"FFprobe rejected video file: {exc.stderr.strip() or 'corrupt stream'}") from exc

    import cv2
    cap = cv2.VideoCapture(str(file_path))
    try:
        if not cap.isOpened():
            raise ValueError("Unable to open video stream.")
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        if w <= 0 or h <= 0:
            raise ValueError("Invalid video frame dimensions.")
    finally:
        cap.release()


def verify_audio_file(file_path: Path, ext: str) -> None:
    """Verify audio container magic bytes and confirm a valid audio stream via ffprobe or soundfile."""
    if ext not in AUDIO_EXTENSIONS:
        raise ValueError(f"Unsupported audio extension '{ext}'.")

    header = _read_header(file_path, 64)
    if not _has_audio_magic(header, ext):
        raise ValueError(f"File contents do not match a valid '{ext}' audio file.")

    try:
        cmd = [
            "ffprobe",
            "-v", "error",
            "-print_format", "json",
            "-show_streams",
            str(file_path),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=True, timeout=15)
        data = json.loads(res.stdout or "{}")
        audio_streams = [s for s in data.get("streams", []) if s.get("codec_type") == "audio"]
        if not audio_streams:
            raise ValueError("Container does not contain an audio stream.")
        return
    except FileNotFoundError:
        pass
    except subprocess.CalledProcessError as exc:
        raise ValueError(f"FFprobe rejected audio file: {exc.stderr.strip() or 'corrupt stream'}") from exc

    import soundfile as sf
    info = sf.info(str(file_path))
    if info.frames <= 0 or info.samplerate <= 0:
        raise ValueError("Audio file contains no playable samples.")


def verify_uploaded_media(
    file_path: Path,
    ext: str,
    media_kind: str,
    allow_psd_svg: bool = False,
) -> Optional[Tuple[Optional[int], Optional[int]]]:
    """Validate uploaded file content matches its declared/expected media kind."""
    try:
        if media_kind == "image":
            return verify_image_file(file_path, ext, allow_psd_svg=allow_psd_svg)
        if media_kind == "video":
            verify_video_file(file_path, ext)
            return None
        if media_kind == "audio":
            verify_audio_file(file_path, ext)
            return None
        raise ValueError(f"Unsupported media_type '{media_kind}'.")
    except ValueError as exc:
        file_path.unlink(missing_ok=True)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


def generate_image_thumbnail(
    src_path: Path,
    thumb_path: Path,
    max_width: int = 360,
    quality: int = 80,
) -> bool:
    """Create a compressed JPEG thumbnail for a raster image."""
    try:
        thumb_path.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(src_path) as img:
            if img.mode not in ("RGB", "L"):
                # Composite transparency onto dark canvas to avoid black artifacts
                rgba = img.convert("RGBA")
                bg = Image.new("RGB", rgba.size, (15, 20, 30))
                bg.paste(rgba, mask=rgba.split()[3])
                out_img = bg
            else:
                out_img = img.convert("RGB")

            if out_img.width > max_width:
                ratio = max_width / float(out_img.width)
                new_h = max(1, int(out_img.height * ratio))
                out_img = out_img.resize((max_width, new_h), Image.Resampling.LANCZOS)

            out_img.save(thumb_path, format="JPEG", quality=quality, optimize=True)
        return thumb_path.exists()
    except Exception:
        return False

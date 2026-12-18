"""
FAMONEMEDIA Reverse AI - Video Upload API
Accepts MP4, MOV, MKV, AVI, WEBM reference video files, enforces server-side
size limits, verifies container/stream contents, and probes initial stream metadata.
"""

from __future__ import annotations
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, status
from backend.app.config import settings
from backend.app.security import (
    VIDEO_EXTENSIONS,
    safe_resolve_under,
    sanitize_filename,
    save_upload_with_limit,
    verify_uploaded_media,
)
from backend.reverse_ai.jobs.storage import storage_manager
from backend.reverse_ai.ingestion.probe import probe_video

router = APIRouter(prefix="/api/projects", tags=["Upload"])

ALLOWED_EXTENSIONS = VIDEO_EXTENSIONS


@router.post("/{project_id}/upload")
async def upload_reference_video(
    project_id: str,
    file: UploadFile = File(...),
):
    safe_resolve_under(settings.OUTPUTS_DIR, project_id)
    project = storage_manager.load_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    clean_name = sanitize_filename(file.filename, "reference.mp4")
    ext = Path(clean_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        await file.close()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{ext}'. Allowed formats: MP4, MOV, MKV, AVI, WEBM.",
        )

    # Save to storage directory with server-side size limit
    safe_filename = f"{project_id}_{clean_name}"
    target_path = safe_resolve_under(settings.STORAGE_DIR, safe_filename)

    await save_upload_with_limit(file, target_path, settings.MAX_VIDEO_UPLOAD_BYTES)
    verify_uploaded_media(target_path, ext, "video")

    try:
        metadata = probe_video(target_path)
    except Exception as e:
        target_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=f"Failed to decode video file: {e}")

    project.video_filename = clean_name
    project.video_path = str(target_path.resolve())
    project.video_metadata = metadata
    project.status = "uploaded"
    storage_manager.save_project(project)

    return {
        "message": "File uploaded and verified successfully",
        "project": project,
        "metadata": metadata,
    }

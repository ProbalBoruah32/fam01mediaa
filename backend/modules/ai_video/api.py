"""
FAMONEMEDIA AI Video Generate - FastAPI Router
Provides endpoints for avatar uploads, TTS previews, generation queuing,
status polling, history management, and central Asset Library ingestion.
"""

from __future__ import annotations
import os
import uuid
import json
import asyncio
import subprocess
from datetime import datetime
from pathlib import Path
from typing import List, Optional, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from backend.database.db import get_db, SessionLocal
from backend.database.models import DBAIVideoJob, DBAsset
from backend.editor.asset_manager import ingest_media_file
from backend.modules.ai_video.schemas import (
    AIVideoGenerateRequest,
    AIVideoJobResponse,
    TTSPreviewRequest,
    TTSPreviewResponse,
    WorkerHealthStatus,
    SaveToAssetsResponse,
    LongCatSettings,
)
from backend.modules.ai_video.storage import (
    validate_and_save_image,
    validate_and_save_audio,
    generate_video_poster,
    IMAGES_DIR,
    AUDIO_DIR,
    VIDEOS_DIR,
    THUMBS_DIR,
)
from backend.app.config import settings
from backend.app.security import (
    AUDIO_EXTENSIONS,
    RASTER_IMAGE_EXTENSIONS,
    safe_resolve_under,
    sanitize_filename,
    save_upload_with_limit,
    verify_uploaded_media,
)
from backend.modules.ai_video.services.comfy_client import comfy_client
from backend.modules.ai_video.services.tts_service import generate_speech, get_available_voices

router = APIRouter(prefix="/api/ai-video", tags=["AI Video Generate"])


@router.get("/health", response_model=WorkerHealthStatus)
def get_worker_health():
    """Checks reachability of the ComfyUI inference worker and reports GPU stats."""
    return comfy_client.check_health()


@router.get("/settings")
def get_generator_settings():
    """Returns available resolutions, voices, and default parameters for LongCat Avatar."""
    return {
        "model_name": "LongCat-Avatar_comfy_bf16",
        "available_resolutions": [
            {"id": "720x1280", "name": "720x1280 (9:16 Portrait - Recommended)", "width": 720, "height": 1280},
            {"id": "1080x1920", "name": "1080x1920 (9:16 Full HD Reels/TikTok)", "width": 1080, "height": 1920},
            {"id": "512x512", "name": "512x512 (1:1 Square Fast Draft)", "width": 512, "height": 512},
            {"id": "1280x720", "name": "1280x720 (16:9 Landscape Video)", "width": 1280, "height": 720},
            {"id": "1920x1080", "name": "1920x1080 (16:9 Full HD Master)", "width": 1920, "height": 1080},
        ],
        "available_voices": get_available_voices(),
        "default_settings": LongCatSettings().dict(),
    }


@router.post("/upload/image")
async def upload_reference_image(file: UploadFile = File(...)):
    """Uploads and validates a reference portrait character image."""
    clean_name = sanitize_filename(file.filename, "avatar.png")
    ext = Path(clean_name).suffix.lower()
    if ext not in {".png", ".jpg", ".jpeg", ".webp"}:
        await file.close()
        raise HTTPException(status_code=400, detail=f"Unsupported image format '{ext}'. Allowed: .png, .jpg, .jpeg, .webp")

    temp_path = safe_resolve_under(IMAGES_DIR, f"tmp_{uuid.uuid4().hex[:8]}{ext}")
    await save_upload_with_limit(file, temp_path, settings.MAX_IMAGE_UPLOAD_BYTES)
    verify_uploaded_media(temp_path, ext, "image")

    try:
        with open(temp_path, "rb") as f:
            path, url, w, h = validate_and_save_image(f, clean_name)
        return {
            "filename": path.name,
            "media_url": url,
            "width": w,
            "height": h,
            "message": "Portrait image uploaded and validated successfully."
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        temp_path.unlink(missing_ok=True)


@router.post("/upload/audio")
async def upload_speech_audio(file: UploadFile = File(...)):
    """Uploads and validates speech audio file."""
    clean_name = sanitize_filename(file.filename, "speech.wav")
    ext = Path(clean_name).suffix.lower()
    if ext not in {".wav", ".mp3", ".m4a", ".aac", ".ogg"}:
        await file.close()
        raise HTTPException(status_code=400, detail=f"Unsupported audio format '{ext}'. Allowed: .wav, .mp3, .m4a, .aac, .ogg")

    temp_path = safe_resolve_under(AUDIO_DIR, f"tmp_{uuid.uuid4().hex[:8]}{ext}")
    await save_upload_with_limit(file, temp_path, settings.MAX_AUDIO_UPLOAD_BYTES)
    verify_uploaded_media(temp_path, ext, "audio")

    try:
        with open(temp_path, "rb") as f:
            path, url, duration = validate_and_save_audio(f, clean_name)
        return {
            "filename": path.name,
            "media_url": url,
            "duration_sec": duration,
            "message": "Speech audio uploaded and validated successfully."
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        temp_path.unlink(missing_ok=True)


@router.post("/tts", response_model=TTSPreviewResponse)
async def preview_tts(req: TTSPreviewRequest):
    """Generates an audio preview using zero-cost local neural speech synthesis."""
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    unique_name = f"tts_{uuid.uuid4().hex[:8]}.mp3"
    out_path = AUDIO_DIR / unique_name

    try:
        duration = await generate_speech(req.text, req.voice_id, out_path)
        return TTSPreviewResponse(
            audio_url=f"/api/ai-video/media/audio/{unique_name}",
            filename=unique_name,
            duration_sec=duration,
            message="TTS preview generated successfully."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS generation failed: {e}")


async def run_generation_background(job_id: str):
    """Background task executing the LongCat avatar generation."""
    db: Session = SessionLocal()
    job = db.query(DBAIVideoJob).filter(DBAIVideoJob.id == job_id).first()
    if not job:
        db.close()
        return

    try:
        job.status = "processing"
        job.progress = 5
        job.step_message = "Validating input portrait and speech audio..."
        db.commit()

        image_path = Path(job.reference_image_path)
        audio_path = Path(job.audio_path)
        settings_dict = json.loads(job.settings_json or "{}")
        settings_obj = LongCatSettings(**settings_dict)

        out_name = f"longcat_{job.id}.mp4"
        out_video_path = VIDEOS_DIR / out_name

        def on_progress(percent: int, message: str):
            # Update job progress in thread-safe db session
            job_sub = db.query(DBAIVideoJob).filter(DBAIVideoJob.id == job_id).first()
            if job_sub and job_sub.status != "cancelled":
                job_sub.progress = percent
                job_sub.step_message = message
                db.commit()

        await comfy_client.execute_generation_job(
            image_path=image_path,
            audio_path=audio_path,
            settings=settings_obj,
            output_video_path=out_video_path,
            progress_callback=on_progress
        )

        # Check if cancelled during run
        db.refresh(job)
        if job.status == "cancelled":
            return

        # Generate poster thumbnail
        poster = generate_video_poster(out_video_path)
        thumb_url = poster[1] if poster else None

        # Extract duration
        try:
            cmd_dur = ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(out_video_path)]
            r = subprocess.run(cmd_dur, capture_output=True, text=True)
            job.duration_sec = round(float(r.stdout.strip()), 2)
        except Exception:
            pass

        job.status = "completed"
        job.progress = 100
        job.step_message = "Generation complete"
        job.output_video_path = str(out_video_path.resolve())
        job.output_video_url = f"/api/ai-video/media/videos/{out_name}"
        job.output_thumbnail_url = thumb_url
        job.completed_at = datetime.utcnow()
        db.commit()

    except Exception as e:
        db.refresh(job)
        job.status = "failed"
        job.progress = 0
        job.error_message = str(e)
        job.step_message = "Generation encountered an error"
        db.commit()
    finally:
        db.close()


@router.post("/generate", response_model=AIVideoJobResponse)
async def create_generation_job(
    req: AIVideoGenerateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Creates a new AI Video Avatar generation job."""
    # 1. Validate Image
    if not req.image_filename:
        raise HTTPException(status_code=400, detail="Reference image is required.")
    img_path = IMAGES_DIR / req.image_filename
    if not img_path.exists():
        raise HTTPException(status_code=400, detail="Specified reference image does not exist.")

    # 2. Validate or Synthesize Audio
    audio_path = None
    if req.audio_mode == "tts":
        if not req.script_text or not req.script_text.strip():
            raise HTTPException(status_code=400, detail="Script text is required for Text-to-Speech mode.")
        tts_name = f"tts_{uuid.uuid4().hex[:8]}.mp3"
        audio_path = AUDIO_DIR / tts_name
        dur = await generate_speech(req.script_text, req.voice_id or "en-US-GuyNeural", audio_path)
    else:
        if not req.audio_filename:
            raise HTTPException(status_code=400, detail="Audio file is required for audio upload mode.")
        audio_path = AUDIO_DIR / req.audio_filename
        if not audio_path.exists():
            raise HTTPException(status_code=400, detail="Specified audio file does not exist.")

    job_id = f"job_aivid_{uuid.uuid4().hex[:10]}"

    db_job = DBAIVideoJob(
        id=job_id,
        title=req.title or "My Talking Avatar",
        status="pending",
        progress=0,
        step_message="Queued for generation",
        model_name="LongCat-Avatar_comfy_bf16",
        reference_image_path=str(img_path.resolve()),
        reference_image_url=f"/api/ai-video/media/images/{img_path.name}",
        audio_mode=req.audio_mode,
        script_text=req.script_text if req.audio_mode == "tts" else None,
        voice_id=req.voice_id if req.audio_mode == "tts" else None,
        audio_path=str(audio_path.resolve()),
        audio_url=f"/api/ai-video/media/audio/{audio_path.name}",
        settings_json=json.dumps(req.settings.dict()),
        width=req.settings.width,
        height=req.settings.height,
        created_at=datetime.utcnow(),
    )
    db.add(db_job)
    db.commit()
    db.refresh(db_job)

    # Launch background executor
    background_tasks.add_task(run_generation_background, job_id)

    return AIVideoJobResponse(
        job_id=db_job.id,
        title=db_job.title,
        status=db_job.status,
        progress=db_job.progress,
        step_message=db_job.step_message,
        model_name=db_job.model_name,
        reference_image_url=db_job.reference_image_url,
        audio_mode=db_job.audio_mode,
        script_text=db_job.script_text,
        voice_id=db_job.voice_id,
        audio_url=db_job.audio_url,
        settings=req.settings.dict(),
        output_video_url=db_job.output_video_url,
        output_thumbnail_url=db_job.output_thumbnail_url,
        duration_sec=db_job.duration_sec,
        width=db_job.width,
        height=db_job.height,
        error_message=db_job.error_message,
        saved_asset_id=db_job.saved_asset_id,
        created_at=db_job.created_at.isoformat(),
        completed_at=db_job.completed_at.isoformat() if db_job.completed_at else None,
    )


@router.get("/jobs/{job_id}", response_model=AIVideoJobResponse)
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    """Polls real-time generation progress and outputs."""
    job = db.query(DBAIVideoJob).filter(DBAIVideoJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    settings_dict = json.loads(job.settings_json or "{}")

    return AIVideoJobResponse(
        job_id=job.id,
        title=job.title,
        status=job.status,
        progress=job.progress,
        step_message=job.step_message,
        model_name=job.model_name,
        reference_image_url=job.reference_image_url,
        audio_mode=job.audio_mode,
        script_text=job.script_text,
        voice_id=job.voice_id,
        audio_url=job.audio_url,
        settings=settings_dict,
        output_video_url=job.output_video_url,
        output_thumbnail_url=job.output_thumbnail_url,
        duration_sec=job.duration_sec,
        width=job.width,
        height=job.height,
        error_message=job.error_message,
        saved_asset_id=job.saved_asset_id,
        created_at=job.created_at.isoformat(),
        completed_at=job.completed_at.isoformat() if job.completed_at else None,
    )


@router.post("/jobs/{job_id}/cancel")
def cancel_job(job_id: str, db: Session = Depends(get_db)):
    """Cancels a pending or processing generation job."""
    job = db.query(DBAIVideoJob).filter(DBAIVideoJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    job.status = "cancelled"
    job.step_message = "Generation cancelled by user"
    db.commit()
    return {"message": "Job cancelled successfully", "job_id": job_id}


@router.get("/history", response_model=List[AIVideoJobResponse])
def get_generation_history(limit: int = 50, db: Session = Depends(get_db)):
    """Returns chronological generation history."""
    jobs = db.query(DBAIVideoJob).order_by(DBAIVideoJob.created_at.desc()).limit(limit).all()
    results = []
    for job in jobs:
        settings_dict = json.loads(job.settings_json or "{}")
        results.append(
            AIVideoJobResponse(
                job_id=job.id,
                title=job.title,
                status=job.status,
                progress=job.progress,
                step_message=job.step_message,
                model_name=job.model_name,
                reference_image_url=job.reference_image_url,
                audio_mode=job.audio_mode,
                script_text=job.script_text,
                voice_id=job.voice_id,
                audio_url=job.audio_url,
                settings=settings_dict,
                output_video_url=job.output_video_url,
                output_thumbnail_url=job.output_thumbnail_url,
                duration_sec=job.duration_sec,
                width=job.width,
                height=job.height,
                error_message=job.error_message,
                saved_asset_id=job.saved_asset_id,
                created_at=job.created_at.isoformat(),
                completed_at=job.completed_at.isoformat() if job.completed_at else None,
            )
        )
    return results


@router.delete("/history/{job_id}")
def delete_generation_record(job_id: str, db: Session = Depends(get_db)):
    """Removes a generation record and cleans up associated files."""
    job = db.query(DBAIVideoJob).filter(DBAIVideoJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    # Remove video if exists
    if job.output_video_path:
        p = Path(job.output_video_path)
        if p.exists():
            p.unlink(missing_ok=True)

    db.delete(job)
    db.commit()
    return {"message": "Generation record removed successfully", "job_id": job_id}


@router.post("/jobs/{job_id}/save-to-assets", response_model=SaveToAssetsResponse)
def save_generated_video_to_asset_library(job_id: str, db: Session = Depends(get_db)):
    """Ingests generated avatar video into FAMONEMEDIA Central Asset Library."""
    job = db.query(DBAIVideoJob).filter(DBAIVideoJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job.status != "completed" or not job.output_video_path:
        raise HTTPException(status_code=400, detail="Cannot save uncompleted video to Asset Library.")

    video_path = Path(job.output_video_path)
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Generated video file missing from disk.")

    asset_name = f"{job.title} (LongCat Avatar).mp4"
    db_asset = ingest_media_file(video_path, asset_name)

    # Link asset to job
    job.saved_asset_id = db_asset.id
    db.commit()

    return SaveToAssetsResponse(
        success=True,
        asset_id=db_asset.id,
        name=db_asset.name,
        media_url=db_asset.media_url,
        thumbnail_url=db_asset.thumbnail_url,
        message="Avatar video successfully saved to central Asset Library!"
    )


# Static file serving endpoints
@router.get("/media/images/{filename}")
def get_avatar_image(filename: str):
    p = safe_resolve_under(IMAGES_DIR, filename)
    if not p.exists() or not p.is_file():
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(str(p))


@router.get("/media/audio/{filename}")
def get_avatar_audio(filename: str):
    p = safe_resolve_under(AUDIO_DIR, filename)
    if not p.exists() or not p.is_file():
        raise HTTPException(status_code=404, detail="Audio not found")
    return FileResponse(str(p))


@router.get("/media/videos/{filename}")
def get_avatar_video(filename: str):
    p = safe_resolve_under(VIDEOS_DIR, filename)
    if not p.exists() or not p.is_file():
        raise HTTPException(status_code=404, detail="Video not found")
    return FileResponse(str(p), media_type="video/mp4")


@router.get("/media/thumbnails/{filename}")
def get_avatar_thumbnail(filename: str):
    p = safe_resolve_under(THUMBS_DIR, filename)
    if not p.exists() or not p.is_file():
        raise HTTPException(status_code=404, detail="Thumbnail not found")
    return FileResponse(str(p), media_type="image/jpeg")

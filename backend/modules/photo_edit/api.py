"""
FAMONEMEDIA Photo Edit Module - FastAPI Router
Provides asset bridging, project synchronization, and image persistence
for the PhotoCraft WebAssembly editing engine.
"""

from __future__ import annotations
import base64
import logging
import mimetypes
import uuid
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from backend.app.config import settings
from backend.app.security import (
    ALL_IMAGE_EXTENSIONS,
    RASTER_IMAGE_EXTENSIONS,
    generate_image_thumbnail,
    safe_resolve_under,
    sanitize_filename,
    save_upload_with_limit,
    verify_uploaded_media,
)

logger = logging.getLogger("FAMONEMEDIA.PhotoEdit")

router = APIRouter(prefix="/api/photo-edit", tags=["Photo Edit"])

IMAGE_EXTENSIONS = ALL_IMAGE_EXTENSIONS
PHOTO_THUMBS_DIR = settings.STORAGE_DIR / "asset_library" / "thumbnails"
PHOTO_THUMBS_DIR.mkdir(parents=True, exist_ok=True)


class SavePhotoPayload(BaseModel):
    name: str = Field(default="Edited Photo", description="Friendly title of the photo")
    filename: str = Field(default="edited_photo.png", description="File name with extension")
    data_url: str = Field(..., description="Base64 data URL of the image")
    project_id: Optional[str] = Field(default=None, description="Optional associated project ID")
    destination: str = Field(default="asset_library", description="'asset_library' or 'uploads'")


class PhotoAssetItem(BaseModel):
    id: str
    name: str
    filename: str
    media_url: str
    thumbnail_url: Optional[str] = None
    file_path: str
    file_size_bytes: int
    media_type: str = "image"
    source: str = "asset_library"
    created_at: str


def _photo_source_roots() -> dict[str, Path]:
    return {
        "asset_library": settings.STORAGE_DIR / "asset_library",
        "storage_root": settings.STORAGE_DIR,
        "storage": settings.STORAGE_DIR,
        "make_edit_assets": settings.STORAGE_DIR / "make_edit_assets",
        "uploads": settings.STORAGE_DIR / "uploads",
    }


@router.get("/health")
def photo_edit_health():
    """Health check endpoint for the Photo Edit module."""
    wasm_dist_path = settings.PROJECT_ROOT / "frontend" / "public" / "photocraft" / "app" / "parts.txt"
    has_wasm = wasm_dist_path.exists()
    return {
        "status": "ok",
        "module": "photo_edit",
        "engine": "photocraft-wasm",
        "engine_version": "0.20.1",
        "wasm_bundle_ready": has_wasm,
        "supported_tools_count": 68,
        "supported_blend_modes": 27,
    }


@router.get("/assets", response_model=List[PhotoAssetItem])
def list_photo_assets():
    """
    Returns all editable image assets available across the FAMONEMEDIA workspace
    (Asset Library, project representative frames, uploaded graphics, and AI avatar portraits).
    """
    items: List[PhotoAssetItem] = []
    seen_paths = set()

    # 1. Inspect storage/asset_library
    asset_lib_dir = settings.STORAGE_DIR / "asset_library"
    if asset_lib_dir.exists():
        for f in asset_lib_dir.iterdir():
            if f.is_file() and f.suffix.lower() in IMAGE_EXTENSIONS:
                seen_paths.add(str(f.resolve()))
                stat = f.stat()
                thumb_url = (
                    f"/api/photo-edit/thumbnail/asset_library/{f.name}"
                    if f.suffix.lower() in RASTER_IMAGE_EXTENSIONS
                    else f"/api/photo-edit/file/{f.name}?source=asset_library"
                )
                items.append(
                    PhotoAssetItem(
                        id=f"lib_{f.stem}",
                        name=f.name,
                        filename=f.name,
                        media_url=f"/api/photo-edit/file/{f.name}?source=asset_library",
                        thumbnail_url=thumb_url,
                        file_path=str(f.resolve()),
                        file_size_bytes=stat.st_size,
                        source="asset_library",
                        created_at=datetime.fromtimestamp(stat.st_mtime).isoformat(),
                    )
                )

    # 2. Inspect root storage/ for images (portraits, generated avatars)
    storage_dir = settings.STORAGE_DIR
    if storage_dir.exists():
        for f in storage_dir.iterdir():
            if f.is_file() and f.suffix.lower() in IMAGE_EXTENSIONS:
                abs_str = str(f.resolve())
                if abs_str not in seen_paths:
                    seen_paths.add(abs_str)
                    stat = f.stat()
                    thumb_url = (
                        f"/api/photo-edit/thumbnail/storage_root/{f.name}"
                        if f.suffix.lower() in RASTER_IMAGE_EXTENSIONS
                        else f"/api/photo-edit/file/{f.name}?source=storage"
                    )
                    items.append(
                        PhotoAssetItem(
                            id=f"storage_{f.stem}",
                            name=f.name,
                            filename=f.name,
                            media_url=f"/api/photo-edit/file/{f.name}?source=storage",
                            thumbnail_url=thumb_url,
                            file_path=abs_str,
                            file_size_bytes=stat.st_size,
                            source="storage_root",
                            created_at=datetime.fromtimestamp(stat.st_mtime).isoformat(),
                        )
                    )

    # 3. Inspect project frames in storage/projects/*/frames/
    projects_dir = settings.STORAGE_DIR / "projects"
    if projects_dir.exists():
        for proj_folder in projects_dir.iterdir():
            if proj_folder.is_dir():
                frames_dir = proj_folder / "frames"
                if frames_dir.exists():
                    for f in frames_dir.iterdir():
                        if f.is_file() and f.suffix.lower() in IMAGE_EXTENSIONS:
                            abs_str = str(f.resolve())
                            if abs_str not in seen_paths:
                                seen_paths.add(abs_str)
                                stat = f.stat()
                                items.append(
                                    PhotoAssetItem(
                                        id=f"frame_{proj_folder.name}_{f.stem}",
                                        name=f"Frame: {proj_folder.name} ({f.name})",
                                        filename=f.name,
                                        media_url=f"/api/media/frame/{proj_folder.name}/{f.name}",
                                        thumbnail_url=f"/api/media/frame/{proj_folder.name}/{f.name}",
                                        file_path=abs_str,
                                        file_size_bytes=stat.st_size,
                                        source=f"project_{proj_folder.name}",
                                        created_at=datetime.fromtimestamp(stat.st_mtime).isoformat(),
                                    )
                                )

    items.sort(key=lambda x: x.created_at, reverse=True)
    return items


@router.get("/thumbnail/{source}/{filename}")
def get_photo_thumbnail(source: str, filename: str):
    """Serves (and lazily generates) compressed JPEG thumbnails for photo picker cards."""
    roots = _photo_source_roots()
    root_dir = roots.get(source)
    if not root_dir:
        raise HTTPException(status_code=400, detail="Invalid thumbnail source")

    clean_name = sanitize_filename(filename, "image.png")
    src_path = safe_resolve_under(root_dir, clean_name)
    if not src_path.exists() or not src_path.is_file():
        raise HTTPException(status_code=404, detail="Source image not found")

    if src_path.suffix.lower() not in RASTER_IMAGE_EXTENSIONS:
        mime_type, _ = mimetypes.guess_type(str(src_path))
        return FileResponse(str(src_path), media_type=mime_type or "application/octet-stream")

    thumb_name = f"pe_{source}_{Path(clean_name).stem}_thumb.jpg"
    thumb_path = safe_resolve_under(PHOTO_THUMBS_DIR, thumb_name)
    if not thumb_path.exists() or thumb_path.stat().st_mtime < src_path.stat().st_mtime:
        if not generate_image_thumbnail(src_path, thumb_path, max_width=360, quality=80):
            mime_type, _ = mimetypes.guess_type(str(src_path))
            return FileResponse(str(src_path), media_type=mime_type or "image/jpeg")

    return FileResponse(str(thumb_path), media_type="image/jpeg")


@router.get("/file/{filename:path}")
def get_photo_file(filename: str, source: str = "asset_library"):
    """
    Safely delivers an image file for PhotoCraft canvas loading.
    """
    clean_name = sanitize_filename(Path(filename).name, "image.png")
    roots = _photo_source_roots()

    ordered_roots: List[Path] = []
    if source in roots:
        ordered_roots.append(roots[source])
    for root in [
        settings.STORAGE_DIR / "asset_library",
        settings.STORAGE_DIR,
        settings.STORAGE_DIR / "make_edit_assets",
        settings.STORAGE_DIR / "uploads",
    ]:
        if root not in ordered_roots:
            ordered_roots.append(root)

    for root in ordered_roots:
        p = safe_resolve_under(root, clean_name)
        if p.exists() and p.is_file():
            mime_type, _ = mimetypes.guess_type(str(p))
            return FileResponse(str(p), media_type=mime_type or "application/octet-stream")

    raise HTTPException(status_code=404, detail=f"Image asset '{clean_name}' not found.")


@router.post("/save-asset")
def save_photo_asset(payload: SavePhotoPayload):
    """
    Saves an edited image exported from PhotoCraft into the FAMONEMEDIA Asset Library
    and optionally registers it with the relational database.
    """
    try:
        _, base64_data = payload.data_url.split(",", 1) if "," in payload.data_url else ("", payload.data_url)
        image_bytes = base64.b64decode(base64_data, validate=True)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid base64 image data payload: {e}",
        )

    if len(image_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty image payload.")
    if len(image_bytes) > settings.MAX_IMAGE_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image payload exceeds server size limit.",
        )

    ext = Path(payload.filename).suffix.lower()
    if not ext or ext not in IMAGE_EXTENSIONS:
        ext = ".png"

    clean_base = Path(sanitize_filename(payload.filename, "edited_photo")).stem or "edited_photo"
    unique_id = uuid.uuid4().hex[:8]
    saved_filename = f"photo_{clean_base}_{unique_id}{ext}"

    dest_dir = settings.STORAGE_DIR / "asset_library"
    dest_dir.mkdir(parents=True, exist_ok=True)
    target_path = safe_resolve_under(dest_dir, saved_filename)

    target_path.write_bytes(image_bytes)
    verify_uploaded_media(target_path, ext, "image", allow_psd_svg=True)
    file_size = len(image_bytes)

    thumb_url = f"/api/photo-edit/file/{saved_filename}?source=asset_library"
    if ext in RASTER_IMAGE_EXTENSIONS:
        thumb_path = safe_resolve_under(PHOTO_THUMBS_DIR, f"pe_asset_library_{Path(saved_filename).stem}_thumb.jpg")
        if generate_image_thumbnail(target_path, thumb_path, max_width=360, quality=80):
            thumb_url = f"/api/photo-edit/thumbnail/asset_library/{saved_filename}"

    asset_id = f"ast_pe_{unique_id}"
    try:
        from backend.database.db import SessionLocal
        from backend.database.models import DBAsset

        db = SessionLocal()
        db_asset = DBAsset(
            id=asset_id,
            name=payload.name or clean_base,
            filename=saved_filename,
            file_path=str(target_path.resolve()),
            media_url=f"/api/photo-edit/file/{saved_filename}?source=asset_library",
            media_type="image",
            file_size_bytes=file_size,
            thumbnail_url=thumb_url,
            tags="photo_edit,photocraft",
            created_at=datetime.utcnow(),
        )
        db.add(db_asset)
        db.commit()
        db.close()
    except Exception as dbe:
        logger.warning(f"Could not write DBAsset record (non-fatal): {dbe}")

    return {
        "success": True,
        "asset_id": asset_id,
        "name": payload.name or clean_base,
        "filename": saved_filename,
        "file_path": str(target_path.resolve()),
        "media_url": f"/api/photo-edit/file/{saved_filename}?source=asset_library",
        "thumbnail_url": thumb_url,
        "file_size_bytes": file_size,
    }


@router.post("/upload")
async def upload_photo_asset(file: UploadFile = File(...), name: Optional[str] = Form(None)):
    """
    Direct user image upload for immediate editing in PhotoCraft.
    """
    clean_name = sanitize_filename(file.filename, "image.png")
    ext = Path(clean_name).suffix.lower()
    if ext not in IMAGE_EXTENSIONS:
        await file.close()
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported format '{ext}'. Supported: {', '.join(sorted(IMAGE_EXTENSIONS))}",
        )

    clean_base = Path(clean_name).stem or "upload"
    unique_id = uuid.uuid4().hex[:8]
    saved_filename = f"upload_{clean_base}_{unique_id}{ext}"

    dest_dir = settings.STORAGE_DIR / "asset_library"
    dest_dir.mkdir(parents=True, exist_ok=True)
    target_path = safe_resolve_under(dest_dir, saved_filename)

    file_size = await save_upload_with_limit(file, target_path, settings.MAX_IMAGE_UPLOAD_BYTES)
    verify_uploaded_media(target_path, ext, "image", allow_psd_svg=True)

    thumb_url = f"/api/photo-edit/file/{saved_filename}?source=asset_library"
    if ext in RASTER_IMAGE_EXTENSIONS:
        thumb_path = safe_resolve_under(PHOTO_THUMBS_DIR, f"pe_asset_library_{Path(saved_filename).stem}_thumb.jpg")
        if generate_image_thumbnail(target_path, thumb_path, max_width=360, quality=80):
            thumb_url = f"/api/photo-edit/thumbnail/asset_library/{saved_filename}"

    return {
        "success": True,
        "filename": saved_filename,
        "name": name or clean_name,
        "media_url": f"/api/photo-edit/file/{saved_filename}?source=asset_library",
        "thumbnail_url": thumb_url,
        "file_size_bytes": file_size,
    }

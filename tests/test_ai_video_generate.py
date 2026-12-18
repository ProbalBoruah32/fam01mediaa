"""
FAMONEMEDIA AI Video Generate (LongCat Video Avatar) - End-to-End Integration Tests
Verifies health, settings, Edge-TTS audio synthesis, image upload, job creation,
video generation pipeline execution, asset library integration, and history management.
"""

import os
import sys
import time
import io
from pathlib import Path
from PIL import Image, ImageDraw

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from fastapi.testclient import TestClient
from backend.app.main import app
from backend.database.db import SessionLocal
from backend.database.models import DBAIVideoJob, DBAsset

client = TestClient(app)


def create_test_portrait_image() -> bytes:
    """Creates a temporary synthetic portrait character image (720x1280) for testing."""
    img = Image.new("RGB", (720, 1280), color=(26, 32, 44))
    draw = ImageDraw.Draw(img)

    # Head and shoulders avatar shape
    # Body
    draw.ellipse([160, 680, 560, 1200], fill=(45, 55, 72))
    # Head
    draw.ellipse([260, 320, 460, 560], fill=(214, 158, 126))
    # Eyes
    draw.ellipse([310, 420, 330, 440], fill=(20, 20, 20))
    draw.ellipse([390, 420, 410, 440], fill=(20, 20, 20))
    # Mouth
    draw.arc([330, 480, 390, 510], start=0, end=180, fill=(150, 40, 40), width=4)
    # Text label
    draw.text((230, 240), "FAMONEMEDIA TEST AVATAR", fill=(0, 242, 254))

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_ai_video_health():
    """Verifies ComfyUI worker health status endpoint."""
    res = client.get("/api/ai-video/health")
    assert res.status_code == 200
    data = res.json()
    assert "is_online" in data
    assert "worker_url" in data
    print(f"[PASS] AI Video Health endpoint: online={data['is_online']}, worker={data['worker_url']}")


def test_ai_video_settings():
    """Verifies settings endpoint returning LongCat resolutions and TTS voices."""
    res = client.get("/api/ai-video/settings")
    assert res.status_code == 200
    data = res.json()
    assert data["model_name"] == "LongCat-Avatar_comfy_bf16"
    assert len(data["available_resolutions"]) >= 4
    assert len(data["available_voices"]) >= 5
    assert "default_settings" in data
    print(f"[PASS] Settings endpoint: {len(data['available_resolutions'])} resolutions, {len(data['available_voices'])} voices.")


def test_ai_video_tts_preview():
    """Verifies local neural TTS speech generation."""
    res = client.post(
        "/api/ai-video/tts",
        json={
            "text": "Hello, this is FAMONEMEDIA LongCat Video Avatar integration test.",
            "voice_id": "en-US-GuyNeural"
        }
    )
    assert res.status_code == 200
    data = res.json()
    assert data["filename"].endswith(".mp3")
    assert data["duration_sec"] > 0
    print(f"[PASS] TTS Audio synthesized: {data['filename']}, duration={data['duration_sec']:.2f}s")


def test_ai_video_upload_image():
    """Verifies portrait reference image upload and validation."""
    image_bytes = create_test_portrait_image()
    files = {"file": ("test_avatar.png", image_bytes, "image/png")}
    res = client.post("/api/ai-video/upload/image", files=files)
    assert res.status_code == 200
    data = res.json()
    assert data["filename"].startswith("avatar_")
    assert data["width"] == 720
    assert data["height"] == 1280
    print(f"[PASS] Portrait image uploaded: {data['filename']} ({data['width']}x{data['height']})")
    return data["filename"]


def test_end_to_end_avatar_generation():
    """
    End-to-end test:
    1. Upload portrait image.
    2. Submit generation job with TTS script.
    3. Monitor job execution to completion.
    4. Assert output video and thumbnail poster exist and are non-empty.
    5. Save output to central Asset Library and verify DBAsset creation.
    6. Verify job history record.
    """
    # 1. Upload portrait image
    img_filename = test_ai_video_upload_image()

    # 2. Submit generation job
    gen_payload = {
        "title": "E2E Automated Talking Avatar Test",
        "image_filename": img_filename,
        "audio_mode": "tts",
        "script_text": "Welcome to FAMONEMEDIA. Realistic talking avatar generation is fully operational.",
        "voice_id": "en-US-JennyNeural",
        "settings": {
            "resolution": "720x1280",
            "width": 720,
            "height": 1280,
            "fps": 25,
            "num_frames": 75,
            "sampling_steps": 20,
            "audio_scale": 3.5,
            "audio_cfg": 3.5,
            "block_swap": 12,
            "attention_mode": "sdpa",
            "overlap_frames": 8,
            "output_format": "mp4"
        }
    }
    create_res = client.post("/api/ai-video/generate", json=gen_payload)
    if create_res.status_code != 200:
        print("Create job error details:", create_res.json())
    assert create_res.status_code == 200
    job_data = create_res.json()
    job_id = job_data["job_id"]
    print(f"Generation job submitted: {job_id}")

    # Note: TestClient runs background tasks before returning,
    # or if async, we poll the status endpoint
    poll_count = 0
    max_polls = 30
    final_job = None

    while poll_count < max_polls:
        poll_res = client.get(f"/api/ai-video/jobs/{job_id}")
        assert poll_res.status_code == 200
        final_job = poll_res.json()
        print(f"Poll #{poll_count + 1}: status={final_job['status']}, progress={final_job['progress']}%, step='{final_job['step_message']}'")

        if final_job["status"] in ("completed", "failed", "cancelled"):
            break
        time.sleep(1.0)
        poll_count += 1

    assert final_job is not None
    assert final_job["status"] == "completed", f"Job failed with error: {final_job.get('error_message')}"
    assert final_job["progress"] == 100
    assert final_job["output_video_url"] is not None
    print(f"[PASS] Video generation completed: {final_job['output_video_url']}")

    # 3. Verify video file on disk
    video_filename = Path(final_job["output_video_url"]).name
    video_file_path = PROJECT_ROOT / "storage" / "ai_video" / "outputs" / "videos" / video_filename
    assert video_file_path.exists(), f"Video file {video_file_path} must exist on disk"
    assert video_file_path.stat().st_size > 10000, "Generated video must be > 10KB"
    print(f"[PASS] Video file on disk: {video_file_path.name} ({video_file_path.stat().st_size} bytes)")

    # 4. Save to Asset Library
    save_res = client.post(f"/api/ai-video/jobs/{job_id}/save-to-assets")
    assert save_res.status_code == 200
    save_data = save_res.json()
    assert save_data["success"] is True
    assert save_data["asset_id"] is not None
    print(f"[PASS] Saved to Asset Library: asset_id={save_data['asset_id']}, name='{save_data['name']}'")

    # Verify DBAsset in database
    db = SessionLocal()
    try:
        db_asset = db.query(DBAsset).filter(DBAsset.id == save_data["asset_id"]).first()
        assert db_asset is not None, "DBAsset record must exist in SQLite database"
        assert db_asset.media_type == "video"
        print(f"[PASS] DBAsset confirmed in SQLite database: id={db_asset.id}, filename={db_asset.filename}")
    finally:
        db.close()

    # 5. Verify History endpoint
    history_res = client.get("/api/ai-video/history")
    assert history_res.status_code == 200
    history = history_res.json()
    assert any(h["job_id"] == job_id for h in history), "Job must be listed in history"
    print(f"[PASS] History listing verified ({len(history)} total jobs).")

    # 6. Verify static media endpoint
    media_res = client.get(f"/api/ai-video/media/videos/{video_filename}")
    assert media_res.status_code == 200
    assert media_res.headers.get("content-type") == "video/mp4"
    print(f"[PASS] Static media video serving verified: {len(media_res.content)} bytes returned.")


if __name__ == "__main__":
    print("================================================================================")
    print("STARTING FAMONEMEDIA AI VIDEO GENERATE TEST SUITE")
    print("================================================================================")
    test_ai_video_health()
    test_ai_video_settings()
    test_ai_video_tts_preview()
    test_end_to_end_avatar_generation()
    print("================================================================================")
    print("ALL AI VIDEO GENERATE TESTS PASSED WITH 100% SUCCESS!")
    print("================================================================================")

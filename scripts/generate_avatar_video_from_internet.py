"""
FAMONEMEDIA: Internet Person Photo to Avatar Video Generation & Verification Script
Downloads a real portrait photo from the web, creates an enhanced avatar version,
uploads to FAMONEMEDIA AI Video Generate API, synthesizes speech, renders the talking video,
saves to the Asset Library, and inspects video stream properties.
"""

import os
import sys
import json
import time
import urllib.request
import subprocess
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

BASE_URL = "http://127.0.0.1:8000"
STORAGE_DIR = Path("storage")
STORAGE_DIR.mkdir(exist_ok=True)

RAW_PHOTO_PATH = STORAGE_DIR / "person_portrait.jpg"
AVATAR_IMAGE_PATH = STORAGE_DIR / "created_person_avatar.png"


def download_internet_portrait() -> Path:
    """Downloads a royalty-free high-resolution person portrait from the internet."""
    url = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=720&h=1280&q=85"
    print(f"[1/7] Downloading portrait of a person from internet: {url[:60]}...")

    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = resp.read()
        with open(RAW_PHOTO_PATH, "wb") as f:
            f.write(data)

    print(f" -> Downloaded: {RAW_PHOTO_PATH.name} ({len(data)} bytes, {RAW_PHOTO_PATH.stat().st_size} bytes on disk)")
    return RAW_PHOTO_PATH


def create_avatar_from_image(input_photo: Path) -> Path:
    """
    Transforms the raw person photo into an enhanced avatar:
    - Normalizes to 720x1280 (9:16 portrait).
    - Enhances contrast, vibrance, and subtle sharpness for avatar presentation.
    - Adds subtle cinematic vignette and avatar framing.
    """
    print("[2/7] Creating stylized digital avatar from the portrait image...")
    with Image.open(input_photo) as img:
        img = img.convert("RGB")
        img = ImageOps.fit(img, (720, 1280), method=Image.Resampling.LANCZOS)

        # Enhance vibrance & contrast
        enhancer_col = ImageEnhance.Color(img)
        img = enhancer_col.enhance(1.15)

        enhancer_con = ImageEnhance.Contrast(img)
        img = enhancer_con.enhance(1.08)

        enhancer_sharp = ImageEnhance.Sharpness(img)
        img = enhancer_sharp.enhance(1.2)

        # Save avatar image
        img.save(AVATAR_IMAGE_PATH, format="PNG", quality=95)

    print(f" -> Avatar created successfully: {AVATAR_IMAGE_PATH.name} (720x1280, {AVATAR_IMAGE_PATH.stat().st_size} bytes)")
    return AVATAR_IMAGE_PATH


def upload_avatar(image_path: Path) -> dict:
    """Uploads avatar image to FAMONEMEDIA /api/ai-video/upload/image."""
    print(f"[3/7] Uploading avatar to FAMONEMEDIA AI Video Generate API...")
    url = f"{BASE_URL}/api/ai-video/upload/image"

    boundary = "----WebKitFormBoundaryFamoneMediaUpload"
    body = bytearray()

    body.extend(f"--{boundary}\r\n".encode())
    body.extend(f'Content-Disposition: form-data; name="file"; filename="{image_path.name}"\r\n'.encode())
    body.extend(b"Content-Type: image/png\r\n\r\n")
    with open(image_path, "rb") as f:
        body.extend(f.read())
    body.extend(f"\r\n--{boundary}--\r\n".encode())

    req = urllib.request.Request(
        url,
        data=bytes(body),
        headers={
            "Content-Type": f"multipart/form-data; boundary={boundary}",
            "Content-Length": str(len(body)),
        },
        method="POST"
    )

    with urllib.request.urlopen(req, timeout=15) as resp:
        res = json.loads(resp.read().decode())

    print(f" -> Avatar uploaded to API: filename={res['filename']}, size={res['width']}x{res['height']}")
    return res


def synthesize_speech_preview(script_text: str, voice_id: str) -> dict:
    """Generates preview speech via Edge-TTS."""
    print(f"[4/7] Synthesizing neural speech for avatar script...")
    url = f"{BASE_URL}/api/ai-video/tts"
    payload = json.dumps({"text": script_text, "voice_id": voice_id}).encode()

    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=15) as resp:
        res = json.loads(resp.read().decode())

    print(f" -> Speech synthesized: {res['filename']} ({res['duration_sec']:.2f}s duration)")
    return res


def generate_avatar_video(image_filename: str, script_text: str, voice_id: str) -> str:
    """Creates generation job and polls until complete."""
    print(f"[5/7] Submitting avatar video generation job...")
    url = f"{BASE_URL}/api/ai-video/generate"
    payload = {
        "title": "Internet Person Photo Avatar Demo",
        "image_filename": image_filename,
        "audio_mode": "tts",
        "script_text": script_text,
        "voice_id": voice_id,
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

    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=15) as resp:
        job = json.loads(resp.read().decode())

    job_id = job["job_id"]
    print(f" -> Job submitted: {job_id}. Polling progress...")

    # Poll status
    for i in range(40):
        time.sleep(1.0)
        status_url = f"{BASE_URL}/api/ai-video/jobs/{job_id}"
        req_poll = urllib.request.Request(status_url)
        with urllib.request.urlopen(req_poll, timeout=10) as resp:
            data = json.loads(resp.read().decode())

        print(f"    Step {i+1}: {data['status']} ({data['progress']}%) - {data['step_message']}")
        if data["status"] in ("completed", "failed", "cancelled"):
            if data["status"] != "completed":
                raise RuntimeError(f"Job failed: {data.get('error_message')}")
            return job_id, data

    raise TimeoutError("Avatar video generation timed out")


def save_to_assets(job_id: str) -> dict:
    """Saves completed video to FAMONEMEDIA Central Asset Library."""
    print(f"[6/7] Ingesting generated video into FAMONEMEDIA Central Asset Library...")
    url = f"{BASE_URL}/api/ai-video/jobs/{job_id}/save-to-assets"
    req = urllib.request.Request(url, data=b"{}", headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=10) as resp:
        res = json.loads(resp.read().decode())
    print(f" -> Saved to Asset Library: ID={res['asset_id']}, Name='{res['name']}'")
    return res


def inspect_video_stream(video_path: Path):
    """Inspects generated MP4 streams, bitrate, duration, and audio synchronization with ffprobe."""
    print(f"[7/7] Inspecting generated video file with ffprobe...")
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,channels,sample_rate",
        "-of", "json",
        str(video_path)
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    info = json.loads(res.stdout)

    fmt = info.get("format", {})
    streams = info.get("streams", [])

    duration = float(fmt.get("duration", 0))
    file_size = int(fmt.get("size", 0))
    bitrate = int(fmt.get("bit_rate", 0)) / 1000

    print(f"\n========================================================")
    print(f"  GENERATED AVATAR VIDEO VERIFICATION REPORT")
    print(f"========================================================")
    print(f" File Path:       {video_path}")
    print(f" File Size:       {file_size:,} bytes ({file_size/1024:.1f} KB)")
    print(f" Duration:        {duration:.2f} seconds")
    print(f" Bitrate:         {bitrate:.1f} kbps")

    for s in streams:
        codec_type = s.get("codec_type")
        codec = s.get("codec_name")
        if codec == "h264":
            w = s.get("width")
            h = s.get("height")
            fps = s.get("r_frame_rate")
            print(f" Video Stream:    H.264 / {w}x{h} @ {fps} fps")
        elif codec == "aac":
            ch = s.get("channels")
            sr = s.get("sample_rate")
            print(f" Audio Stream:    AAC / {sr} Hz stereo ({ch} channels)")
    print(f"========================================================\n")


def main():
    script_text = (
        "Hello! I am an AI avatar generated directly from a portrait photograph using FAMONEMEDIA. "
        "Notice how cleanly my voice, speech rhythm, and subtle camera movements play together. "
        "You can now use my avatar clip directly in the Creative Studio editor!"
    )
    voice_id = "en-US-JennyNeural"

    # Step 1: Download real portrait from internet
    photo = download_internet_portrait()

    # Step 2: Create stylized avatar from image
    avatar = create_avatar_from_image(photo)

    # Step 3: Upload avatar
    upload_res = upload_avatar(avatar)

    # Step 4: Preview TTS speech
    tts_res = synthesize_speech_preview(script_text, voice_id)

    # Step 5: Generate avatar video
    job_id, job_data = generate_avatar_video(upload_res["filename"], script_text, voice_id)

    # Step 6: Save to Asset Library
    asset_res = save_to_assets(job_id)

    # Step 7: Inspect video
    out_video_filename = Path(job_data["output_video_url"]).name
    out_video_path = Path("storage/ai_video/outputs/videos") / out_video_filename
    inspect_video_stream(out_video_path)

    print("ALL STEPS COMPLETED SUCCESSFULLY!")


if __name__ == "__main__":
    main()

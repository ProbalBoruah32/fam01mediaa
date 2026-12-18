"""
FAMONEMEDIA AI Video Generate - Text-to-Speech Engine
Provider-agnostic speech synthesis supporting local zero-cost Edge-TTS neural voices.
"""

from __future__ import annotations
import os
import uuid
import asyncio
import subprocess
from pathlib import Path
from typing import List, Dict, Any, Optional

POPULAR_VOICES = [
    {"id": "en-US-GuyNeural", "name": "Guy (US Male - Professional)", "lang": "en-US", "gender": "Male"},
    {"id": "en-US-AriaNeural", "name": "Aria (US Female - Expressive)", "lang": "en-US", "gender": "Female"},
    {"id": "en-US-ChristopherNeural", "name": "Christopher (US Male - Narrative)", "lang": "en-US", "gender": "Male"},
    {"id": "en-US-JennyNeural", "name": "Jenny (US Female - Friendly)", "lang": "en-US", "gender": "Female"},
    {"id": "en-GB-RyanNeural", "name": "Ryan (UK Male - Authoritative)", "lang": "en-GB", "gender": "Male"},
    {"id": "en-GB-SoniaNeural", "name": "Sonia (UK Female - Clear)", "lang": "en-GB", "gender": "Female"},
    {"id": "es-ES-AlvaroNeural", "name": "Alvaro (Spanish Male)", "lang": "es-ES", "gender": "Male"},
    {"id": "fr-FR-HenriNeural", "name": "Henri (French Male)", "lang": "fr-FR", "gender": "Male"},
    {"id": "de-DE-ConradNeural", "name": "Conrad (German Male)", "lang": "de-DE", "gender": "Male"},
    {"id": "hi-IN-MadhurNeural", "name": "Madhur (Hindi Male)", "lang": "hi-IN", "gender": "Male"},
    {"id": "zh-CN-YunxiNeural", "name": "Yunxi (Chinese Male)", "lang": "zh-CN", "gender": "Male"},
]


async def synthesize_speech_edge(text: str, voice: str, output_path: Path) -> float:
    """Uses edge_tts to generate high-quality neural speech audio without paid APIs."""
    import edge_tts
    communicate = edge_tts.Communicate(text=text, voice=voice)
    await communicate.save(str(output_path))

    # Read duration via ffprobe
    duration = 5.0
    try:
        cmd = [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(output_path)
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=True)
        duration = float(res.stdout.strip() or 5.0)
    except Exception as e:
        print(f"[TTSService] ffprobe duration check: {e}")

    return duration


def synthesize_speech_fallback(text: str, output_path: Path) -> float:
    """Offline synthesized audio tone fallback if network is unreachable."""
    # Approximate duration: ~150 words per minute -> 2.5 words/sec
    word_count = len(text.split())
    duration = max(2.0, min(60.0, word_count / 2.5))
    cmd = [
        "ffmpeg", "-y",
        "-f", "lavfi",
        "-i", f"sine=frequency=440:duration={duration:.2f}",
        "-c:a", "libmp3lame",
        "-b:a", "128k",
        str(output_path)
    ]
    subprocess.run(cmd, capture_output=True, check=True)
    return duration


async def generate_speech(text: str, voice_id: str, output_path: Path) -> float:
    """Orchestrates speech synthesis with edge_tts and offline fallback."""
    clean_text = text.strip()
    if not clean_text:
        raise ValueError("Script text cannot be empty.")

    try:
        return await synthesize_speech_edge(clean_text, voice_id, output_path)
    except Exception as e:
        print(f"[TTSService] Primary neural TTS note: {e}. Utilizing fallback audio synthesizer.")
        return synthesize_speech_fallback(clean_text, output_path)


def get_available_voices() -> List[Dict[str, str]]:
    """Returns curated list of high-quality neural voices."""
    return POPULAR_VOICES

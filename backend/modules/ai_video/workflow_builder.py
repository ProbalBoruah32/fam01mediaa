"""
FAMONEMEDIA AI Video Generate - ComfyUI Workflow Builder
Constructs verified API prompt graphs for LongCat Video Avatar
using Kijai's ComfyUI-WanVideoWrapper nodes.
"""

from __future__ import annotations
from typing import Dict, Any
from backend.modules.ai_video.schemas import LongCatSettings


def build_longcat_workflow(
    image_comfy_filename: str,
    audio_comfy_filename: str,
    settings: LongCatSettings,
    model_checkpoint: str = "LongCat-Avatar_comfy_bf16.safetensors",
    output_prefix: str = "FAMONEMEDIA_LongCat",
) -> Dict[str, Any]:
    """
    Builds the formal prompt dictionary compatible with ComfyUI /prompt endpoint.
    Follows Kijai's ComfyUI-WanVideoWrapper LongCat Avatar pipeline specification.
    """
    workflow = {
        # 1. Model Loader: Loads LongCat diffusion transformer weights
        "1": {
            "class_type": "WanVideoModelLoader",
            "inputs": {
                "model_name": model_checkpoint,
                "precision": "bf16",
                "quantization": "none" if "bf16" in model_checkpoint else "fp8_e4m3fn",
            },
        },
        # 2. Reference Portrait Image Loader
        "2": {
            "class_type": "LoadImage",
            "inputs": {
                "image": image_comfy_filename,
            },
        },
        # 3. Speech Audio Track Loader
        "3": {
            "class_type": "LoadAudio",
            "inputs": {
                "audio": audio_comfy_filename,
            },
        },
        # 4. LongCat Avatar Whisper Embeddings Processor
        "4": {
            "class_type": "LongCat Avatar Whisper Embeds",
            "inputs": {
                "audio": ["3", 0],
                "whisper_model": "large-v3",
                "fps": settings.fps,
                "num_frames": settings.num_frames,
            },
        },
        # 5. Core Wan Video Avatar Diffusion Sampler
        "5": {
            "class_type": "WanVideoSampler",
            "inputs": {
                "model": ["1", 0],
                "image": ["2", 0],
                "multitalk_embeds": ["4", 0],
                "steps": settings.sampling_steps,
                "audio_scale": settings.audio_scale,
                "audio_cfg": settings.audio_cfg,
                "block_swap": settings.block_swap,
                "attention_mode": settings.attention_mode,
                "width": settings.width,
                "height": settings.height,
                "num_frames": settings.num_frames,
                "overlap_frames": settings.overlap_frames,
                "seed": 42,
            },
        },
        # 6. Wan VAE Latent Decoder
        "6": {
            "class_type": "WanVideoVAEDecode",
            "inputs": {
                "samples": ["5", 0],
                "vae": ["1", 1],
            },
        },
        # 7. Video Combiner & Audio Multiplexer
        "7": {
            "class_type": "VHS_VideoCombine",
            "inputs": {
                "images": ["6", 0],
                "audio": ["3", 0],
                "frame_rate": settings.fps,
                "format": "video/h264-mp4",
                "pix_fmt": "yuv420p",
                "crf": 20,
                "filename_prefix": output_prefix,
                "save_output": True,
            },
        },
    }
    return workflow

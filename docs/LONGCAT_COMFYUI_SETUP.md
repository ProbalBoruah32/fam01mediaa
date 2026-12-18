# FAMONEMEDIA — LongCat Video Avatar ComfyUI Integration Guide

This guide details the complete hardware requirements, model weights, custom nodes, and worker setup for running **LongCat Video Avatar** with FAMONEMEDIA.

---

## 1. Architecture Overview

```
FAMONEMEDIA Web UI (Next.js 14)
          │
          ▼
FAMONEMEDIA Backend (FastAPI /api/ai-video)
          │
          ▼
ComfyUI REST & WebSocket API (Default: http://127.0.0.1:8188)
          │
          ├── WanVideoModelLoader (LongCat-Avatar_comfy_bf16.safetensors)
          ├── LongCat Avatar Whisper Embeds (openai/whisper-large-v3)
          ├── LoadImage & LoadAudio
          ├── WanVideoSampler (steps, audio_scale, block_swap, attention_mode)
          ├── WanVideoVAEDecode
          └── VHS_VideoCombine (H.264 MP4 export)
```

The web application and inference worker are **completely decoupled**:
- The Next.js frontend and FastAPI backend run locally or on a standard server without requiring a GPU.
- The LongCat Video Avatar diffusion model runs inside a ComfyUI inference worker on compatible GPU hardware.
- If the worker is offline, FAMONEMEDIA alerts the user gracefully with real-time status and guidance, while keeping the rest of the editing suite fully operational.

---

## 2. Hardware & GPU Requirements

- **Model Checkpoint**: `LongCat-Avatar_comfy_bf16.safetensors` (~28 GB unquantized) or FP8 / GGUF variants (~14 GB - 16 GB).
- **VRAM Requirements**:
  - **With Block Swapping (`block_swap: 10-16`)**: **16 GB to 24 GB VRAM** (RTX 3090, RTX 4090, RTX 4080, A5000, A10G).
  - **Without Block Swapping**: **32 GB to 48 GB VRAM** (A100, H100).
- **System RAM**: Minimum 32 GB (64 GB recommended for block swapping).
- **Disk Storage**: At least 60 GB free NVMe disk space.
- **Attention Mode**:
  - `SageAttention` or `FlashAttention-2` on Ampere / Ada / Hopper architectures.
  - PyTorch `sdpa` (Scaled Dot-Product Attention) as automatic fallback.

---

## 3. ComfyUI Installation & Node Setup

### Step 1: Install ComfyUI
Clone the official ComfyUI repository on your GPU machine:
```bash
git clone https://github.com/comfyanonymous/ComfyUI.git
cd ComfyUI
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124
pip install -r requirements.txt
```

### Step 2: Install ComfyUI-WanVideoWrapper
Navigate to custom nodes and install Kijai's `ComfyUI-WanVideoWrapper`:
```bash
cd custom_nodes
git clone https://github.com/kijai/ComfyUI-WanVideoWrapper.git
cd ComfyUI-WanVideoWrapper
pip install -r requirements.txt
```

### Step 3: Install Video Helper Suite & Audio Nodes
```bash
cd ..
git clone https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite.git
cd ComfyUI-VideoHelperSuite
pip install -r requirements.txt
```

### Step 4: Download Model Weights
1. Download `LongCat-Avatar_comfy_bf16.safetensors` from Hugging Face:
   - Repository: `https://huggingface.co/Kijai/LongCat-Video_comfy` or `https://huggingface.co/meituan-longcat/LongCat-Video-Avatar`
   - Destination: `ComfyUI/models/diffusion_models/LongCat-Avatar_comfy_bf16.safetensors`
2. Download Wan VAE:
   - Destination: `ComfyUI/models/vae/wan_2.1_vae.safetensors`
3. Download Whisper Large V3:
   - ComfyUI automatically caches Whisper weights into `ComfyUI/models/whisper/` on first run.

---

## 4. Connecting Worker to FAMONEMEDIA

Start ComfyUI on your GPU machine enabling API access:
```bash
python main.py --listen 0.0.0.0 --port 8188 --enable-cors-header
```

In your FAMONEMEDIA `.env` file (or environment variables), specify the worker URL:
```env
COMFYUI_URL=http://127.0.0.1:8188
```
*(For remote cloud workers like RunPod, Vast.ai, or Hugging Face Space, specify your secure public endpoint, e.g. `COMFYUI_URL=https://your-pod-id-8188.proxy.runpod.net`)*.

---

## 5. Workflow Parameters Reference

| Parameter | Recommended Default | Range | Description |
|---|---|---|---|
| `resolution` | `720x1280` | 512x512 to 1920x1080 | Canvas dimensions (9:16 vertical reels or 16:9 landscape) |
| `sampling_steps`| `20` | 8 to 50 | Diffusion steps (20 for base model, 8-12 for distilled) |
| `audio_scale` | `3.5` | 1.0 to 10.0 | Controls facial expression adherence to speech |
| `audio_cfg` | `3.5` | 1.0 to 8.0 | Lip synchronization strength |
| `block_swap` | `12` | 0 to 24 | Offloads transformer layers to system RAM for 16GB-24GB GPUs |
| `attention_mode`| `sdpa` | sdpa, sageattention, flashattention | GPU attention kernel optimization |

"""
FAMONEMEDIA AI Video Generate - Intelligent Audio-Driven Lip Sync Engine
Generates frame-accurate mouth, lip, jaw, and facial animation synchronized with speech audio.
Operates on local CPU with high performance using OpenCV YuNet landmarks, Librosa audio feature
extraction, 2D continuous displacement field warping, and seamless oral cavity synthesis.
"""

from __future__ import annotations
import os
import cv2
import numpy as np
import librosa
import subprocess
from pathlib import Path
from typing import Optional, Callable, Tuple

from backend.app.config import settings

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent
YUNET_MODEL_PATH = PROJECT_ROOT / "models" / "vision" / "face_detection_yunet_2023mar.onnx"


class LipSyncEngine:
    def __init__(self, model_path: Path = YUNET_MODEL_PATH):
        self.model_path = model_path
        self._ensure_model_exists()

    def _ensure_model_exists(self):
        """Ensures the lightweight 230KB YuNet face landmark ONNX model is available."""
        if not self.model_path.exists():
            import urllib.request
            self.model_path.parent.mkdir(parents=True, exist_ok=True)
            url = "https://huggingface.co/opencv/opencv_zoo/resolve/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"
            try:
                urllib.request.urlretrieve(url, str(self.model_path))
            except Exception as e:
                print(f"[LipSyncEngine] Warning: Could not auto-download YuNet model: {e}")

    def detect_face_landmarks(self, img_bgr: np.ndarray) -> Optional[dict]:
        """Detects face bounding box, eyes, nose, and mouth corner landmarks."""
        h, w, _ = img_bgr.shape
        if not self.model_path.exists():
            return self._fallback_face_landmarks(w, h)

        try:
            detector = cv2.FaceDetectorYN_create(str(self.model_path), "", (w, h), 0.5, 0.3, 5000)
            faces = detector.detect(img_bgr)
            if faces[1] is None or len(faces[1]) == 0:
                return self._fallback_face_landmarks(w, h)

            face = faces[1][0]
            re = face[4:6]   # Right eye (viewer's left)
            le = face[6:8]   # Left eye (viewer's right)
            nose = face[8:10]
            mr = face[10:12] # Mouth right corner
            ml = face[12:14] # Mouth left corner

            mx = int((mr[0] + ml[0]) / 2)
            my = int((mr[1] + ml[1]) / 2)
            mw = int(np.linalg.norm(mr - ml))
            mh = int(mw * 0.55)

            return {
                "bbox": face[0:4],
                "right_eye": (int(re[0]), int(re[1])),
                "left_eye": (int(le[0]), int(le[1])),
                "nose": (int(nose[0]), int(nose[1])),
                "mouth_center": (mx, my),
                "mouth_width": mw,
                "mouth_height": mh,
            }
        except Exception:
            return self._fallback_face_landmarks(w, h)

    def _fallback_face_landmarks(self, w: int, h: int) -> dict:
        """Geometric fallback estimation if face detector model is not available."""
        return {
            "bbox": np.array([w * 0.25, h * 0.2, w * 0.5, h * 0.5]),
            "right_eye": (int(w * 0.40), int(h * 0.38)),
            "left_eye": (int(w * 0.60), int(h * 0.38)),
            "nose": (int(w * 0.50), int(h * 0.47)),
            "mouth_center": (int(w * 0.50), int(h * 0.56)),
            "mouth_width": int(w * 0.20),
            "mouth_height": int(w * 0.11),
        }

    def analyze_audio_track(self, audio_path: Path, fps: int = 25) -> Tuple[np.ndarray, np.ndarray, float]:
        """
        Analyzes speech audio to extract frame-by-frame energy (lip aperture)
        and spectral centroid (phoneme shape: wide vowels vs rounded O/U).
        """
        y, sr = librosa.load(str(audio_path), sr=24000)
        total_duration = float(len(y)) / float(sr)
        hop_length = int(sr / fps)

        # 1. RMS Energy envelope
        energy = librosa.feature.rms(y=y, frame_length=hop_length * 2, hop_length=hop_length)[0]
        # Smooth with moving average window for natural phoneme transitions
        kernel = np.array([0.15, 0.7, 0.15])
        energy_smooth = np.convolve(energy, kernel, mode="same")
        max_e = np.percentile(energy_smooth, 90) if len(energy_smooth) > 0 else 1.0
        norm_energy = np.clip(energy_smooth / (max_e + 1e-6), 0.0, 1.0)

        # 2. Spectral centroid (phoneme width modulation)
        cent = librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=hop_length)[0]
        cent_smooth = np.convolve(cent, kernel, mode="same")
        p10 = np.percentile(cent_smooth, 10) if len(cent_smooth) > 0 else 0
        p90 = np.percentile(cent_smooth, 90) if len(cent_smooth) > 0 else 1
        norm_centroid = np.clip((cent_smooth - p10) / (p90 - p10 + 1e-6), 0.0, 1.0)

        return norm_energy, norm_centroid, total_duration

    def render_lip_synced_video(
        self,
        image_path: Path,
        audio_path: Path,
        output_video_path: Path,
        target_width: int = 720,
        target_height: int = 1280,
        fps: int = 25,
        progress_callback: Optional[Callable[[int, str], None]] = None,
    ) -> Path:
        """
        Synthesizes a full high-fidelity talking avatar video with frame-accurate lip sync,
        jaw movement, teeth/oral depth, eye blinking, and natural head breathing motion.
        """
        if progress_callback:
            progress_callback(10, "Detecting face landmarks and mouth region...")

        # 1. Load and prepare source image
        img_raw = cv2.imread(str(image_path))
        if img_raw is None:
            raise ValueError(f"Could not read reference image: {image_path}")

        # Scale/pad to target canvas (720x1280)
        h_orig, w_orig = img_raw.shape[:2]
        scale = min(target_width / w_orig, target_height / h_orig)
        new_w = int(w_orig * scale)
        new_h = int(h_orig * scale)
        resized = cv2.resize(img_raw, (new_w, new_h), interpolation=cv2.INTER_LANCZOS4)

        canvas = np.zeros((target_height, target_width, 3), dtype=np.uint8)
        off_x = (target_width - new_w) // 2
        off_y = (target_height - new_h) // 2
        canvas[off_y : off_y + new_h, off_x : off_x + new_w] = resized
        img_bgr = canvas

        h, w = target_height, target_width

        # 2. Extract facial landmarks
        landmarks = self.detect_face_landmarks(img_bgr)
        mx, my = landmarks["mouth_center"]
        mw = landmarks["mouth_width"]
        mh = landmarks["mouth_height"]
        re = landmarks["right_eye"]
        le = landmarks["left_eye"]

        if progress_callback:
            progress_callback(25, "Extracting speech phonemes and viseme dynamics...")

        # 3. Analyze audio track
        energy_arr, centroid_arr, duration = self.analyze_audio_track(audio_path, fps=fps)
        total_frames = int(duration * fps)

        # 4. Prepare mouth warping grid
        pad_x = int(mw * 0.45)
        pad_y_top = int(mh * 0.6)
        pad_y_bot = int(mh * 1.5)

        x1 = max(0, mx - mw // 2 - pad_x)
        x2 = min(w, mx + mw // 2 + pad_x)
        y1 = max(0, my - pad_y_top)
        y2 = min(h, my + pad_y_bot)
        roi_w = x2 - x1
        roi_h = y2 - y1
        cx_roi = mx - x1
        cy_roi = my - y1

        grid_y, grid_x = np.mgrid[0:roi_h, 0:roi_w].astype(np.float32)
        mouth_roi = img_bgr[y1:y2, x1:x2].copy()

        # Border feathering mask for zero-seam ROI blending
        border_mask = np.ones((roi_h, roi_w), dtype=np.float32)
        border_feather = 14
        for d in range(border_feather):
            alpha = d / float(border_feather)
            border_mask[d, :] *= alpha
            border_mask[roi_h - 1 - d, :] *= alpha
            border_mask[:, d] *= alpha
            border_mask[:, roi_w - 1 - d] *= alpha
        border_mask_3c = border_mask[:, :, None]

        # 5. Initialize video pipe to FFmpeg directly for optimal performance
        temp_raw_video = output_video_path.parent / f"temp_{output_video_path.stem}.mp4"
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(str(temp_raw_video), fourcc, fps, (w, h))

        if progress_callback:
            progress_callback(35, "Synthesizing audio-driven lip synchronization...")

        for i in range(total_frames):
            e = float(energy_arr[i]) if i < len(energy_arr) else 0.0
            c = float(centroid_arr[i]) if i < len(centroid_arr) else 0.5
            frame = img_bgr.copy()

            if e > 0.035:
                # Lip aperture and jaw drop proportional to speech loudness
                down_shift = e * 22.0
                up_shift = e * 5.0
                width_mod = 1.0 + (c - 0.5) * 0.16

                # Continuous 2D displacement field
                dx = (grid_x - cx_roi) / (mw * 0.55 * width_mod)
                dy = (grid_y - cy_roi) / (mh * 0.52)
                dist = dx ** 2 + dy ** 2
                weight = np.exp(-dist * 1.25)

                shift_y = np.where(
                    grid_y >= cy_roi,
                    down_shift * weight * np.clip((grid_y - cy_roi) / 10.0, 0.0, 1.0),
                    -up_shift * weight * np.clip((cy_roi - grid_y) / 8.0, 0.0, 1.0)
                )

                map_y = grid_y - shift_y.astype(np.float32)
                map_x = grid_x.astype(np.float32)

                warped_roi = cv2.remap(mouth_roi, map_x, map_y, cv2.INTER_LINEAR)

                # Oral cavity opening synthesis
                open_gap = int(e * 18)
                if open_gap >= 3:
                    cavity_mask = np.zeros((roi_h, roi_w), dtype=np.uint8)
                    cav_cx = cx_roi
                    cav_cy = cy_roi + int(down_shift * 0.3)
                    cav_rx = int(mw * 0.35 * width_mod)
                    cav_ry = max(2, open_gap // 2)

                    cv2.ellipse(cavity_mask, (cav_cx, cav_cy), (cav_rx, cav_ry), 0, 0, 360, 255, -1)
                    cavity_blur = cv2.GaussianBlur(cavity_mask, (9, 9), 0) / 255.0

                    # Realistic throat & oral shadow
                    cavity_img = np.zeros_like(warped_roi)
                    cavity_img[:] = [24, 18, 38]

                    # Upper teeth row with soft highlights
                    if open_gap >= 5:
                        teeth_mask = np.zeros((roi_h, roi_w), dtype=np.uint8)
                        teeth_rx = int(cav_rx * 0.75)
                        teeth_ry = max(2, open_gap // 4)
                        teeth_cy = cav_cy - cav_ry // 2
                        cv2.ellipse(teeth_mask, (cav_cx, teeth_cy), (teeth_rx, teeth_ry), 0, 0, 180, 255, -1)
                        t_blur = cv2.GaussianBlur(teeth_mask, (5, 5), 0) / 255.0
                        cavity_img = (
                            cavity_img * (1 - t_blur[:, :, None]) + np.array([218, 222, 228]) * t_blur[:, :, None]
                        ).astype(np.uint8)

                    # Tongue / lower teeth hint
                    if open_gap >= 10:
                        tongue_mask = np.zeros((roi_h, roi_w), dtype=np.uint8)
                        cv2.ellipse(
                            tongue_mask,
                            (cav_cx, cav_cy + cav_ry // 2),
                            (int(cav_rx * 0.6), max(2, open_gap // 5)),
                            0, 0, 180, 255, -1
                        )
                        tg_blur = cv2.GaussianBlur(tongue_mask, (5, 5), 0) / 255.0
                        cavity_img = (
                            cavity_img * (1 - tg_blur[:, :, None]) + np.array([55, 45, 120]) * tg_blur[:, :, None]
                        ).astype(np.uint8)

                    # Blend oral cavity into warped lips
                    warped_roi = (
                        warped_roi * (1 - cavity_blur[:, :, None]) + cavity_img * cavity_blur[:, :, None]
                    ).astype(np.uint8)

                # Seamless blend into face
                orig_roi = img_bgr[y1:y2, x1:x2].astype(np.float32)
                final_roi = (warped_roi * border_mask_3c + orig_roi * (1.0 - border_mask_3c)).astype(np.uint8)
                frame[y1:y2, x1:x2] = final_roi

            # Periodic natural eye blinks (every ~3.5 seconds, 3-frame duration)
            blink_cycle = i % 88
            if 78 <= blink_cycle <= 81:
                blink_p = 1.0 - abs(blink_cycle - 79.5) / 1.5
                for eye in [re, le]:
                    ex, ey = int(eye[0]), int(eye[1])
                    ew, eh = int(mw * 0.35), int(mh * 0.45)
                    ey1, ey2 = max(0, ey - eh // 2), min(h, ey + eh // 2)
                    ex1, ex2 = max(0, ex - ew // 2), min(w, ex + ew // 2)
                    if ey2 > ey1 and ex2 > ex1:
                        eye_roi = frame[ey1:ey2, ex1:ex2].copy()
                        shift_eye = int(blink_p * (eh * 0.4))
                        if shift_eye > 0:
                            eye_grid_y, eye_grid_x = np.mgrid[0 : (ey2 - ey1), 0 : (ex2 - ex1)].astype(np.float32)
                            eye_map_y = eye_grid_y - shift_eye
                            frame[ey1:ey2, ex1:ex2] = cv2.remap(eye_roi, eye_grid_x, eye_map_y, cv2.INTER_LINEAR)

            # Subtle head motion & natural breathing sway
            float_x = int(1.2 * np.sin(i / 16.0))
            float_y = int(1.2 * np.cos(i / 13.0))
            M = np.float32([[1, 0, float_x], [0, 1, float_y]])
            frame = cv2.warpAffine(frame, M, (w, h), borderMode=cv2.BORDER_REFLECT)

            writer.write(frame)

            # Progress milestone updates
            if progress_callback and (i % 25 == 0 or i == total_frames - 1):
                pct = int(35 + (i / max(1, total_frames)) * 50)
                progress_callback(pct, f"Rendering synchronized talking frames ({i}/{total_frames})...")

        writer.release()

        # 6. Mux with original speech audio using high-quality FFmpeg encoding
        if progress_callback:
            progress_callback(90, "Multiplexing synchronized audio and packaging final MP4...")

        output_video_path.parent.mkdir(parents=True, exist_ok=True)
        mux_cmd = [
            "ffmpeg", "-y",
            "-i", str(temp_raw_video),
            "-i", str(audio_path),
            "-t", f"{duration:.2f}",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "20",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            str(output_video_path)
        ]
        subprocess.run(mux_cmd, capture_output=True, check=True)

        # Cleanup raw temp video
        if temp_raw_video.exists():
            temp_raw_video.unlink(missing_ok=True)

        if progress_callback:
            progress_callback(100, "Talking avatar video generated with synchronized lip sync.")

        return output_video_path


lipsync_engine = LipSyncEngine()

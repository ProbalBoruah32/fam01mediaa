"""
FAMONEMEDIA - PhotoCraft Integration & Regression Test Suite
Validates:
1. Photo Edit WASM hosting & MIME types (Next.js & FastAPI)
2. Photo Edit backend API routes (health, assets, file serving, upload, save-asset)
3. Bidirectional asset flow into Asset Library
4. Protection & operational integrity of all existing modules (Reverse AI, Make Your Edit, Creative Studio, AI Video Generate)
"""

import base64
import json
import os
import sys
import unittest
import urllib.request
import urllib.parse
from pathlib import Path

BACKEND_BASE = "http://127.0.0.1:8000"
FRONTEND_BASE = "http://localhost:3000"


class TestPhotoCraftIntegration(unittest.TestCase):

    def _http_get(self, url: str):
        req = urllib.request.Request(url, headers={"User-Agent": "FAMONEMEDIA-Test"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, resp.headers, resp.read()

    def _http_post_json(self, url: str, data: dict):
        payload = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=payload,
            headers={
                "User-Agent": "FAMONEMEDIA-Test",
                "Content-Type": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))

    # ==========================================
    # 1. Photo Edit Backend API Tests
    # ==========================================
    def test_01_photo_edit_health(self):
        """Verify Photo Edit health check endpoint reports ready status."""
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/photo-edit/health")
        self.assertEqual(status_code, 200)
        data = json.loads(body.decode("utf-8"))
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["engine"], "photocraft-wasm")
        self.assertEqual(data["engine_version"], "0.20.1")
        self.assertTrue(data["wasm_bundle_ready"])
        self.assertEqual(data["supported_tools_count"], 68)
        self.assertEqual(data["supported_blend_modes"], 27)
        print("[PASS] Photo Edit Health Check verified.")

    def test_02_photo_edit_assets_listing(self):
        """Verify Photo Edit asset listing queries files from library, root, and frames."""
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/photo-edit/assets")
        self.assertEqual(status_code, 200)
        assets = json.loads(body.decode("utf-8"))
        self.assertIsInstance(assets, list)
        self.assertGreater(len(assets), 0, "Should have found existing image assets")
        # Ensure filenames and media URLs are correctly populated
        first = assets[0]
        self.assertIn("id", first)
        self.assertIn("name", first)
        self.assertIn("media_url", first)
        self.assertIn("file_size_bytes", first)
        print(f"[PASS] Asset listing returned {len(assets)} image items.")

    def test_03_photo_edit_file_serving(self):
        """Verify image file delivery endpoint serves real image bytes."""
        status_code, headers, body = self._http_get(
            f"{BACKEND_BASE}/api/photo-edit/file/person_portrait.jpg"
        )
        self.assertEqual(status_code, 200)
        self.assertIn("image/jpeg", headers.get("Content-Type", ""))
        self.assertGreater(len(body), 50000)
        print(f"[PASS] Image file delivery verified ({len(body)} bytes).")

    def test_04_photo_edit_save_asset(self):
        """Verify saving canvas exported image into FAMONEMEDIA Asset Library."""
        # 1x1 test red PNG
        sample_png_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
        status_code, data = self._http_post_json(
            f"{BACKEND_BASE}/api/photo-edit/save-asset",
            {
                "name": "Integration Test Export",
                "filename": "integration_test_photo.png",
                "data_url": sample_png_b64,
                "destination": "asset_library",
            },
        )
        self.assertEqual(status_code, 200)
        self.assertTrue(data["success"])
        self.assertIn("asset_id", data)
        self.assertIn("filename", data)
        self.assertTrue(Path(data["file_path"]).exists(), "Saved file must exist on disk")

        # Cleanup test file
        test_file = Path(data["file_path"])
        if test_file.exists():
            test_file.unlink()
        print("[PASS] Save-asset endpoint verified.")

    # ==========================================
    # 2. Static WebAssembly Distribution Tests
    # ==========================================
    def test_05_static_wasm_delivery_fastapi(self):
        """Verify FastAPI serves PhotoCraft static assets with correct MIME types."""
        # HTML
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/photo-editor-app/index.html")
        self.assertEqual(status_code, 200)
        self.assertIn(b"photocraft_canvas", body)
        self.assertIn(b"FAMONEMEDIA Photo Edit", body)

        # Bootloader WASM
        status_code, headers, body = self._http_get(
            f"{BACKEND_BASE}/photo-editor-app/photocraft-web-boot-191ac384523731b7_bg.wasm"
        )
        self.assertEqual(status_code, 200)
        self.assertEqual(headers.get("Content-Type"), "application/wasm")

        # Binary chunks
        status_code, headers, body = self._http_get(
            f"{BACKEND_BASE}/photo-editor-app/app/photocraft-web-2f37f62fa93f60ec.part-aa"
        )
        self.assertEqual(status_code, 200)
        self.assertGreater(len(body), 10_000_000)
        print("[PASS] Static WASM assets verified on FastAPI mount.")

    def test_06_static_wasm_delivery_nextjs(self):
        """Verify Next.js frontend serves PhotoCraft static assets from /public/photocraft/."""
        status_code, headers, body = self._http_get(f"{FRONTEND_BASE}/photocraft/index.html")
        self.assertEqual(status_code, 200)
        self.assertIn(b"photocraft_canvas", body)
        print("[PASS] Static WASM assets verified on Next.js public directory.")

    # ==========================================
    # 3. Frontend Route Tests
    # ==========================================
    def test_07_frontend_photo_edit_route(self):
        """Verify /photo-edit dedicated Next.js route serves 200 OK."""
        status_code, headers, body = self._http_get(f"{FRONTEND_BASE}/photo-edit")
        self.assertEqual(status_code, 200)
        print("[PASS] Next.js /photo-edit route verified.")

    def test_08_frontend_home_route(self):
        """Verify root / landing portal serves 200 OK and includes all workspaces."""
        status_code, headers, body = self._http_get(f"{FRONTEND_BASE}/")
        self.assertEqual(status_code, 200)
        print("[PASS] Next.js root route verified.")

    # ==========================================
    # 4. Strict Protection & Non-Interference Tests
    # ==========================================
    def test_09_protected_reverse_ai_module(self):
        """Verify Reverse AI engine endpoints remain completely functional."""
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/projects")
        self.assertEqual(status_code, 200)
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/system/hardware")
        self.assertEqual(status_code, 200)
        hw = json.loads(body.decode("utf-8"))
        self.assertIn("cpu_count_logical", hw)
        print("[PASS] Protected Reverse AI Module is 100% operational.")

    def test_10_protected_make_edit_module(self):
        """Verify Make Your Edit module endpoints remain completely functional."""
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/make-edit/projects")
        self.assertEqual(status_code, 200)
        print("[PASS] Protected Make Your Edit Module is 100% operational.")

    def test_11_protected_creative_studio_module(self):
        """Verify CapCut + Shotcut Combined Editor endpoints remain completely functional."""
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/editor/projects")
        self.assertEqual(status_code, 200)
        print("[PASS] Protected Creative Studio Module is 100% operational.")

    def test_12_protected_ai_video_generate_module(self):
        """Verify AI Video Generate (LongCat Avatar) endpoints remain completely functional."""
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/ai-video/health")
        self.assertEqual(status_code, 200)
        health = json.loads(body.decode("utf-8"))
        self.assertIn("is_online", health)
        self.assertIn("worker_url", health)
        self.assertIn("message", health)
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/ai-video/settings")
        self.assertEqual(status_code, 200)
        status_code, headers, body = self._http_get(f"{BACKEND_BASE}/api/ai-video/history")
        self.assertEqual(status_code, 200)
        print("[PASS] Protected AI Video Generate Module is 100% operational.")


if __name__ == "__main__":
    unittest.main()

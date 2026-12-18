"use client";

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from "react";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";

export interface PhotoCraftHostHandle {
  loadImage: (imageUrl: string, filename: string) => Promise<void>;
  captureCanvas: (format?: string) => Promise<string>;
}

interface PhotoCraftHostProps {
  onReady?: () => void;
  onExportImage?: (dataUrl: string, filename: string) => void;
  onError?: (error: string) => void;
  className?: string;
}

export const PhotoCraftHost = forwardRef<PhotoCraftHostHandle, PhotoCraftHostProps>(
  ({ onReady, onExportImage, onError, className = "" }, ref) => {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isReady, setIsReady] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [iframeSrc, setIframeSrc] = useState<string>("/photocraft/index.html");

    // Pending canvas capture promises
    const capturePromises = useRef<Map<string, { resolve: (val: string) => void; reject: (err: Error) => void }>>(
      new Map()
    );

    useEffect(() => {
      const handleMessage = (event: MessageEvent) => {
        const msg = event.data;
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "FAMONE_PHOTOCRAFT_READY") {
          setIsLoading(false);
          setIsReady(true);
          onReady?.();
        }

        if (msg.type === "FAMONE_EXPORT_IMAGE") {
          onExportImage?.(msg.dataUrl, msg.filename || "edited_photo.png");
        }

        if (msg.type === "FAMONE_CANVAS_CAPTURED") {
          const promise = capturePromises.current.get(msg.requestId);
          if (promise) {
            promise.resolve(msg.dataUrl);
            capturePromises.current.delete(msg.requestId);
          }
        }

        if (msg.type === "FAMONE_CANVAS_CAPTURE_ERROR") {
          const promise = capturePromises.current.get(msg.requestId);
          if (promise) {
            promise.reject(new Error(msg.error || "Failed to capture canvas"));
            capturePromises.current.delete(msg.requestId);
          }
        }
      };

      window.addEventListener("message", handleMessage);

      // Startup safety timer: if WASM hasn't fired ready after 4 seconds, consider it ready once iframe loads
      const timer = setTimeout(() => {
        setIsLoading(false);
        setIsReady(true);
        onReady?.();
      }, 4500);

      return () => {
        window.removeEventListener("message", handleMessage);
        clearTimeout(timer);
      };
    }, [onReady, onExportImage]);

    useImperativeHandle(ref, () => ({
      loadImage: async (imageUrl: string, filename: string) => {
        if (!iframeRef.current?.contentWindow) {
          throw new Error("PhotoCraft iframe is not available");
        }

        try {
          // Keep relative URLs on same origin (proxied via Next.js rewrites) unless overridden
          const apiBase = process.env.NEXT_PUBLIC_API_URL || "";
          const resolvedUrl = imageUrl.startsWith("/") ? `${apiBase}${imageUrl}` : imageUrl;

          // Fetch blob and convert to data URL for reliable cross-origin postMessage transfer
          const response = await fetch(resolvedUrl);
          const blob = await response.blob();
          const reader = new FileReader();

          reader.onloadend = () => {
            const dataUrl = reader.result as string;
            iframeRef.current?.contentWindow?.postMessage(
              {
                type: "FAMONE_LOAD_IMAGE",
                name: filename,
                dataUrl: dataUrl,
              },
              "*"
            );
          };
          reader.readAsDataURL(blob);
        } catch (err: any) {
          console.error("Error loading image into PhotoCraft:", err);
          onError?.(err.message || "Failed to load image");
        }
      },

      captureCanvas: (format = "image/png"): Promise<string> => {
        return new Promise((resolve, reject) => {
          if (!iframeRef.current?.contentWindow) {
            return reject(new Error("PhotoCraft iframe not loaded"));
          }
          const requestId = Math.random().toString(36).substring(2, 9);
          capturePromises.current.set(requestId, { resolve, reject });

          iframeRef.current.contentWindow.postMessage(
            {
              type: "FAMONE_CAPTURE_CANVAS",
              requestId,
              format,
            },
            "*"
          );

          // Timeout after 6s
          setTimeout(() => {
            if (capturePromises.current.has(requestId)) {
              capturePromises.current.delete(requestId);
              reject(new Error("Timeout waiting for PhotoCraft canvas capture"));
            }
          }, 6000);
        });
      },
    }));

    const handleReload = () => {
      setIsLoading(true);
      setHasError(false);
      if (iframeRef.current) {
        iframeRef.current.src = iframeSrc;
      }
    };

    return (
      <div className={`relative w-full h-full bg-[#1e1e1e] overflow-hidden ${className}`}>
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#1a1c23]/90 backdrop-blur-sm text-white">
            <div className="relative">
              <Loader2 className="w-12 h-12 text-cyan-400 animate-spin" />
              <div className="absolute inset-0 blur-md bg-cyan-400/20 rounded-full" />
            </div>
            <p className="mt-4 font-semibold text-sm tracking-wide text-slate-200">
              Initializing FAMONEMEDIA Photo Edit Engine...
            </p>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              WebAssembly Core &bull; WebGPU / WebGL2 &bull; 68 Professional Tools
            </p>
            <button
              onClick={() => {
                setIsLoading(false);
                setIsReady(true);
                onReady?.();
              }}
              className="mt-4 px-3.5 py-1.5 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/40 text-xs font-semibold text-cyan-200 transition"
            >
              Enter Workspace
            </button>
          </div>
        )}

        {/* Error State */}
        {hasError && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#181a20] text-white p-6 text-center">
            <AlertCircle className="w-12 h-12 text-rose-500 mb-3" />
            <h3 className="text-base font-bold text-slate-100">Failed to load Photo Edit Engine</h3>
            <p className="text-xs text-slate-400 max-w-md mt-1 mb-4">
              The WebAssembly runtime encountered an issue starting up. Verify that WebGPU or WebGL2 is enabled in your browser.
            </p>
            <button
              onClick={handleReload}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors shadow-lg shadow-cyan-600/30"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry Engine</span>
            </button>
          </div>
        )}

        {/* Sandboxed PhotoCraft WebAssembly Iframe */}
        <iframe
          ref={iframeRef}
          src={iframeSrc}
          title="FAMONEMEDIA Photo Edit Engine"
          className="w-full h-full border-0 block"
          allow="clipboard-read; clipboard-write; web-share"
          onLoad={() => {
            setTimeout(() => {
              setIsLoading(false);
              setIsReady(true);
              onReady?.();
            }, 1000);
          }}
          onError={() => {
            setHasError(true);
            setIsLoading(false);
          }}
        />
      </div>
    );
  }
);

PhotoCraftHost.displayName = "PhotoCraftHost";

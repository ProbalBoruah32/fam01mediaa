"use client";

import React, { useRef, useState } from "react";
import { PhotoCraftHost, PhotoCraftHostHandle } from "./PhotoCraftHost";
import { PhotoEditToolbar } from "./PhotoEditToolbar";
import { AssetPickerModal, PhotoAsset } from "./AssetPickerModal";
import { PhotoEditInfoModal } from "./PhotoEditInfoModal";

interface PhotoEditWorkspaceProps {
  onBackToPortal?: () => void;
  onSwitchToEditor?: () => void;
  onSwitchToReverseStudio?: () => void;
  onSwitchToMakeEdit?: () => void;
  onSwitchToAIVideo?: () => void;
}

export const PhotoEditWorkspace: React.FC<PhotoEditWorkspaceProps> = ({
  onBackToPortal,
  onSwitchToEditor,
  onSwitchToReverseStudio,
  onSwitchToMakeEdit,
  onSwitchToAIVideo,
}) => {
  const hostRef = useRef<PhotoCraftHostHandle>(null);
  const [isAssetPickerOpen, setIsAssetPickerOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [activePhotoName, setActivePhotoName] = useState<string>("PhotoCraft Document");

  const showNotification = (msg: string) => {
    setSaveSuccessMessage(msg);
    setTimeout(() => {
      setSaveSuccessMessage(null);
    }, 4000);
  };

  // 1. Loading an asset from the picker
  const handleSelectAsset = async (asset: PhotoAsset) => {
    setActivePhotoName(asset.name);
    try {
      await hostRef.current?.loadImage(asset.media_url, asset.filename);
      showNotification(`Loaded "${asset.name}" into canvas`);
    } catch (err: any) {
      console.error("Failed to load asset into canvas:", err);
      alert(`Could not load image: ${err.message || err}`);
    }
  };

  // 2. Uploading a local file
  const handleUploadFile = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("name", file.name);

    const res = await fetch("/api/photo-edit/upload", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Upload failed");
    }

    const data = await res.json();
    setActivePhotoName(data.name);
    await hostRef.current?.loadImage(data.media_url, data.filename);
    showNotification(`Uploaded & loaded "${data.name}"`);
  };

  // 3. Saving canvas to Asset Library
  const handleSaveToAssetLibrary = async () => {
    if (!hostRef.current) return;
    setIsSaving(true);
    try {
      const dataUrl = await hostRef.current.captureCanvas("image/png");
      const res = await fetch("/api/photo-edit/save-asset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: activePhotoName ? `Edited ${activePhotoName}` : "Edited Photo",
          filename: `${activePhotoName || "edited_photo"}.png`,
          data_url: dataUrl,
          destination: "asset_library",
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to save photo");
      }

      const saved = await res.json();
      showNotification(`Saved "${saved.name}" to Asset Library!`);
    } catch (err: any) {
      console.error("Save to Asset Library error:", err);
      alert(`Save error: ${err.message || err}`);
    } finally {
      setIsSaving(false);
    }
  };

  // 4. Send to Video Editor (Creative Studio)
  const handleSendToVideoEditor = async () => {
    if (!hostRef.current) return;
    setIsSaving(true);
    try {
      const dataUrl = await hostRef.current.captureCanvas("image/png");
      const res = await fetch("/api/photo-edit/save-asset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `Timeline Overlay - ${activePhotoName}`,
          filename: `timeline_photo_${Date.now()}.png`,
          data_url: dataUrl,
          destination: "asset_library",
        }),
      });

      if (res.ok) {
        showNotification("Photo saved! Switching to Creative Studio...");
        setTimeout(() => {
          onSwitchToEditor?.();
        }, 800);
      }
    } catch (err: any) {
      console.error("Send to Video Editor error:", err);
      alert(`Send error: ${err.message || err}`);
    } finally {
      setIsSaving(false);
    }
  };

  // 5. Handling native PhotoCraft File -> Save or Export click
  const handleExportCaptured = async (dataUrl: string, filename: string) => {
    try {
      const res = await fetch("/api/photo-edit/save-asset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: filename,
          filename: filename,
          data_url: dataUrl,
          destination: "asset_library",
        }),
      });
      if (res.ok) {
        showNotification(`Auto-saved exported "${filename}" to Asset Library!`);
      }
    } catch (e) {
      console.warn("Auto-save export notice:", e);
    }
  };

  return (
    <div className="flex flex-col w-full min-h-[100dvh] lg:h-[100dvh] bg-[#07090e] overflow-x-hidden lg:overflow-hidden select-none">
      {/* Top Navigation & Action Toolbar */}
      <PhotoEditToolbar
        onBackToPortal={onBackToPortal}
        onOpenAssetPicker={() => setIsAssetPickerOpen(true)}
        onSaveToAssetLibrary={handleSaveToAssetLibrary}
        onSendToVideoEditor={onSwitchToEditor ? handleSendToVideoEditor : undefined}
        isSaving={isSaving}
        saveSuccessMessage={saveSuccessMessage}
        onOpenInfoModal={() => setIsInfoModalOpen(true)}
      />

      {/* Main PhotoCraft Workspace Area */}
      <div className="flex-1 relative w-full min-h-[calc(100dvh-3.5rem)] overflow-hidden">
        <PhotoCraftHost
          ref={hostRef}
          onExportImage={handleExportCaptured}
          onError={(err) => console.error("PhotoCraft Host Error:", err)}
          className="w-full h-full"
        />
      </div>

      {/* Asset Picker Modal */}
      <AssetPickerModal
        isOpen={isAssetPickerOpen}
        onClose={() => setIsAssetPickerOpen(false)}
        onSelectAsset={handleSelectAsset}
        onUploadFile={handleUploadFile}
      />

      {/* Engine & License Info Modal */}
      <PhotoEditInfoModal
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
      />
    </div>
  );
};

"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { PhotoEditWorkspace } from "../../components/photo-edit/PhotoEditWorkspace";

export default function PhotoEditPage() {
  const router = useRouter();

  return (
    <PhotoEditWorkspace
      onBackToPortal={() => router.push("/")}
      onSwitchToEditor={() => router.push("/")}
      onSwitchToReverseStudio={() => router.push("/")}
      onSwitchToMakeEdit={() => router.push("/")}
      onSwitchToAIVideo={() => router.push("/ai-video-generate")}
    />
  );
}

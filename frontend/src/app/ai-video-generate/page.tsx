"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { VideoGenerator } from "./components/VideoGenerator";

export default function AIVideoGeneratePage() {
  const router = useRouter();

  return (
    <VideoGenerator
      onBackToPortal={() => router.push("/")}
      onOpenCreativeStudio={() => router.push("/")}
      onOpenReverseStudio={() => router.push("/")}
      onOpenMakeEdit={() => router.push("/")}
    />
  );
}

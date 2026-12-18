import { Project, UnifiedTimeline, JobStatus, HardwareInfo } from "./types";

const API_BASE = ""; // Relative path proxied by Next.js rewrites to http://127.0.0.1:8000

export class ApiRequestError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

async function parseErrorDetail(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
  } catch {
    // Ignore parse errors
  }
  return fallback;
}

export async function createProject(name: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to create project"), res.status);
  }
  return res.json();
}

export async function listProjects(signal?: AbortSignal): Promise<Project[]> {
  const res = await fetch(`${API_BASE}/api/projects`, { signal, cache: "no-store" });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to list projects"), res.status);
  }
  return res.json();
}

export async function getProject(projectId: string, signal?: AbortSignal): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}`, { signal, cache: "no-store" });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to get project"), res.status);
  }
  return res.json();
}

export async function uploadVideo(projectId: string, file: File): Promise<{ project: Project }> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/api/projects/${projectId}/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Upload failed"), res.status);
  }
  return res.json();
}

export async function analyzeProject(projectId: string): Promise<{ job_id: string }> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/analyze`, {
    method: "POST",
  });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Analysis request failed"), res.status);
  }
  return res.json();
}

export async function getJobStatus(jobId: string, signal?: AbortSignal): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}`, { signal, cache: "no-store" });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to get job status"), res.status);
  }
  return res.json();
}

export async function cancelJob(jobId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}/cancel`, { method: "POST" });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to cancel job"), res.status);
  }
}

export async function getTimeline(projectId: string): Promise<UnifiedTimeline> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/timeline`, { cache: "no-store" });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Timeline not ready or not found"), res.status);
  }
  return res.json();
}

export async function patchTimeline(
  projectId: string,
  patchData: { clips: any[] }
): Promise<UnifiedTimeline> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/timeline`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patchData),
  });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to update timeline"), res.status);
  }
  return res.json();
}

export function getExportUrl(projectId: string, format: "otio" | "edl" | "json" | "srt" | "csv"): string {
  return `${API_BASE}/api/projects/${projectId}/export?format=${format}`;
}

export async function getHardwareInfo(signal?: AbortSignal): Promise<HardwareInfo> {
  const res = await fetch(`${API_BASE}/api/system/hardware`, { signal, cache: "no-store" });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to get hardware specs"), res.status);
  }
  return res.json();
}

export async function getModelsStatus(): Promise<any> {
  const res = await fetch(`${API_BASE}/api/system/models`, { cache: "no-store" });
  if (!res.ok) {
    throw new ApiRequestError(await parseErrorDetail(res, "Failed to get model status"), res.status);
  }
  return res.json();
}

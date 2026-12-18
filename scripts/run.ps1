# ==============================================================================
# FAMONEMEDIA Reverse AI - Local Application Launcher
# Run this in the VS Code PowerShell terminal: .\scripts\run.ps1
# ==============================================================================

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " Starting FAMONEMEDIA Reverse AI (Local CPU Engine)" -ForegroundColor Cyan
Write-Host " Backend:  http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host " Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host " Press Ctrl+C in this terminal to stop both servers." -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

$Root = Resolve-Path "$PSScriptRoot\.."

# Start Backend in background process
Write-Host "Starting FastAPI Backend on port 8000..." -ForegroundColor Yellow
$backendJob = Start-Process -FilePath "python" -ArgumentList "-m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000" -WorkingDirectory $Root -PassThru

# Wait for Backend to become healthy before starting Frontend
$healthUrl = "http://127.0.0.1:8000/api/health"
$maxAttempts = 30
$backendHealthy = $false

Write-Host "Waiting for backend health check ($healthUrl)..." -ForegroundColor Yellow
for ($attempt = 1; $attempt -le $maxAttempts; $attempt++) {
    if ($backendJob.HasExited) {
        Write-Host "ERROR: Backend process exited prematurely with exit code $($backendJob.ExitCode)." -ForegroundColor Red
        exit 1
    }

    try {
        $resp = Invoke-RestMethod -Uri $healthUrl -Method Get -TimeoutSec 2 -ErrorAction Stop
        if ($resp -and $resp.status -eq "healthy") {
            $backendHealthy = $true
            Write-Host "Backend is healthy (attempt $attempt/$maxAttempts)." -ForegroundColor Green
            break
        }
    } catch {
        # Backend still starting up
    }

    Start-Sleep -Seconds 1
}

if (-not $backendHealthy) {
    Write-Host "ERROR: FastAPI backend did not become healthy at $healthUrl within $maxAttempts seconds. Frontend will not be started." -ForegroundColor Red
    if ($backendJob -and !$backendJob.HasExited) {
        Stop-Process -Id $backendJob.Id -Force
    }
    exit 1
}

# Start Frontend
Write-Host "Starting Next.js Frontend on port 3000..." -ForegroundColor Yellow
Set-Location -Path "$Root\frontend"

try {
    npm run start
} finally {
    Write-Host "Shutting down servers..." -ForegroundColor Yellow
    if ($backendJob -and !$backendJob.HasExited) {
        Stop-Process -Id $backendJob.Id -Force
    }
    Set-Location -Path $Root
    Write-Host "All processes stopped cleanly." -ForegroundColor Green
}

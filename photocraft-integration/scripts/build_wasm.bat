@echo off
REM FAMONEMEDIA PhotoCraft WebAssembly Build Script (Windows)
REM Requirements: rustup, rustc (1.83+), wasm32-unknown-unknown target, trunk (0.21+)

echo ========================================================
echo  FAMONEMEDIA PhotoCraft WebAssembly Compiler
echo ========================================================

where trunk >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] 'trunk' is not installed or not in PATH.
    echo Install trunk with: cargo install --locked trunk
    exit /b 1
)

where rustc >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] 'rustc' is not installed or not in PATH.
    exit /b 1
)

cd "%~dp0..\upstream\apps\photocraft-web"
echo Building photocraft-web release bundle...
trunk build --release

if %ERRORLEVEL% equ 0 (
    echo [SUCCESS] WebAssembly bundle built into dist/
    echo Copying to frontend/public/photocraft/
    xcopy /E /I /Y dist\* "%~dp0..\..\frontend\public\photocraft\"
) else (
    echo [ERROR] Build failed.
    exit /b 1
)

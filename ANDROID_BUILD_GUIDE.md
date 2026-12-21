# PORAN GOLPO AI V1.0 — Android Build Guide

**App Name:** Poran Golpo AI  
**Package ID:** `com.poran.golpoai` (Debug: `com.poran.golpoai.debug`)  
**Developer:** Md Saiful Islam Poran · Poran Studio  
**Min SDK:** Android 8.0 (API 26) · **Target SDK:** Android 15 (API 35)

## Building via GitHub Actions

1. Push this repository to GitHub (`main` branch).
2. Open the **Actions** tab and run **PORAN GOLPO AI Android Build**.
3. Download **`poran-golpo-ai-debug-apk`** from the workflow artifacts.

### Optional Signed Release APK & AAB

Add these GitHub repository secrets under **Settings → Secrets and variables → Actions**:
- `KEYSTORE_BASE64`
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

When all four secrets are present, the workflow automatically produces and uploads `poran-golpo-ai-release-apk` and `poran-golpo-ai-release-aab`. Debug builds run independently without any secrets.

## Server AI Configuration

Never hardcode private Gemini API keys inside the Android APK or GitHub repository.
Host the `server.ts` backend with `GEMINI_API_KEY` set as a server secret, then enter that HTTPS server URL in **Settings → Backend Server URL** inside the standalone APK.

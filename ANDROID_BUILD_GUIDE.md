# Milk Khata — Android Build & Installation Guide

**App Name:** Milk Khata  
**Package ID:** `com.poran.milkkhata` (Debug: `com.poran.milkkhata.debug`)  
**Developer:** Md Saiful Islam Poran · Poran Studio  
**Min SDK:** Android 8.0 (API 26) · **Target SDK:** Android 15 (API 35)

## Architecture & Crash Prevention

- Built as a fresh, zero-AndroidX runtime host to prevent `androidx.startup.InitializationProvider`, lifecycle, savedstate, and R8 reflection crashes on startup.
- Uncaught exceptions are captured by `MilkKhataApp` and routed to an isolated `:crash` recovery screen (`CrashActivity`) instead of silently closing back to the home screen.
- Minimal permissions only: `INTERNET` and `ACCESS_NETWORK_STATE`.
- Bundled offline web assets are served via `https://appassets.androidplatform.net/` so IndexedDB offline persistence works reliably even without an internet connection.

## Building via GitHub Actions (Recommended)

1. Push this repository to GitHub (`main` branch).
2. Open the **Actions** tab and run **Milk Khata Android Build**.
3. Download **`milk-khata-debug-apk`** from the workflow artifacts.

### Optional Signed Release APK & AAB

Configure these repository secrets under **Settings → Secrets and variables → Actions**:
- `KEYSTORE_BASE64` — base64-encoded release `.jks` keystore
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

When all four secrets are set, GitHub Actions also builds and uploads `milk-khata-release-apk` and `milk-khata-release-aab`.

## Installing the APK on Android

1. Download `app-debug.apk` from the GitHub Actions artifact zip and extract it.
2. Tap the APK on your Android phone and allow **Install unknown apps** if prompted.
3. Open **Milk Khata** and continue with your Google account.
4. For production Google Sign-In inside an APK, verify `appassets.androidplatform.net` is added to **Firebase Console → Authentication → Authorized domains**, and deploy the `/functions` backend or configure your hosted server URL.

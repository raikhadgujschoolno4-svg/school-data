# Android APK Packaging Guide — School Information App

This project is pre-configured with `capacitor.config.ts`, `public/manifest.json`, a custom app icon (`src/assets/images/school_app_icon_1796104791014.jpg`), splash screen settings (`#173B65`), and browser/hardware back-button navigation (`popstate`) so it is ready to package as an Android APK using Capacitor.

> **Note:** Generating a signed `.apk` requires the Android SDK and Android Studio locally (no APK has been compiled in this web sandbox).

## Step-by-Step Build & Signed APK Instructions

1. **Install Capacitor & Android Platform** (in your local project folder):
   ```bash
   npm install
   npm install @capacitor/core @capacitor/cli @capacitor/android
   ```

2. **Build the Production Web Bundle**:
   ```bash
   npm run build
   ```
   This outputs the production bundle into `dist/`.

3. **Initialize Android Project & Sync Assets**:
   ```bash
   npx cap add android
   npx cap sync android
   ```

4. **Configure App Icon & Splash Screen** (optional automated asset generation):
   ```bash
   npm install -D @capacitor/assets
   # Copy src/assets/images/school_app_icon_1796104791014.jpg to assets/icon.png (and assets/splash.png)
   npx capacitor-assets generate --android
   ```

5. **Open in Android Studio & Build Signed Release APK**:
   ```bash
   npx cap open android
   ```
   Inside Android Studio:
   - Go to **Build → Generate Signed Bundle / APK...**
   - Select **APK** and click **Next**.
   - Create a new Key Store (`.jks`) or choose your existing release keystore, fill in the alias and passwords, and click **Next**.
   - Choose the **release** build variant and click **Create**.
   - Your signed APK will be generated at `android/app/release/app-release.apk`.

6. **Important Note for Google Sign-In on Android APK**:
   - In the Google Cloud / Firebase Console (`gen-lang-client-0083085814`), add your Android app SHA-1 fingerprint (from your release keystore) or use your authorized OAuth web origin if using custom tabs / Capacitor Browser plugin for Google Sign-In.

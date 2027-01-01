# UC-Care · Ulcerative Colitis Tracker

A minimalist, **100% local-first** Ulcerative Colitis health tracker built for **5-second bathroom check-ins**, real-time **SCCAI** scoring, and clean A4 clinic summaries — with **zero accounts, zero servers, and zero tracking**.

- **Download Android APK:** [Latest GitHub Release](https://github.com/ylianchen/UC-Care/releases/latest)
- **Web App / PWA (iOS, Android & Desktop):** [app.uc-care.workers.dev](https://app.uc-care.workers.dev/)
- **Download Page (GitHub Pages):** [ylianchen.github.io/UC-Care](https://ylianchen.github.io/UC-Care/)

---

## Features

- **5-Second Quick Log** — Bristol Stool Scale (1–7), rectal bleeding, mucus, urgency/tenesmus, automatic nocturnal flag (22:00–06:00), optional pain/time/notes.
- **Meals & Daily Check-in** — Log safe foods/triggers with localized preset foods and medications.
- **Daily Timeline & Real-Time SCCAI** — Review and edit any day's entries with live SCCAI scoring (remission / watch / flare).
- **Trends & Clinical Anchors** — 7/30/90-day SCCAI and stool frequency charts overlaid with fecal calprotectin, CRP, medication changes, and endoscopy events.
- **Doctor-Ready A4 Summary & JSON Backup** — Print/save a clean single-page PDF report for clinic visits, plus full JSON export/import and a 14-day demo dataset preview.
- **4 Languages** — English (default), 中文, 日本語, Deutsch.
- **Light / Dark / System Theme** — Eye-friendly dark mode for nighttime visits.

## Privacy & Data Ownership

All records are stored **100% locally on your device** in IndexedDB (`Dexie`). There is no backend database, no login, and no analytics. You can export or wipe all records anytime under **Report → Data Ownership & Backup**.

## Installation

### Android (Offline APK via Capacitor)
1. Download the latest `UC-Care-v*.apk` from [Releases](https://github.com/ylianchen/UC-Care/releases/latest).
2. Install the APK on Android 8.0+ (allow installing from your browser/file manager when prompted).
3. Works 100% offline with zero Chrome dependency and transparent edge-to-edge system bars.

### iPhone / iPad (PWA)
1. Open [app.uc-care.workers.dev](https://app.uc-care.workers.dev/) in **Safari**.
2. Tap **Share** → scroll down → **Add to Home Screen**.

> **Migrating between Web PWA and Android APK:** Browser storage and the standalone APK sandbox are isolated. Use **Report → Export JSON** in the old app, then **Import JSON** in the new one.

## Development & Building

```bash
# Install dependencies
npm install

# Run local web dev server
npm run dev

# Run checks & unit tests
npx tsc --noEmit
npm test
npm run lint

# Build Cloudflare Workers PWA bundle (.cloudflare/output/...)
npm run build

# Build offline Capacitor web bundle (dist/) & sync Android project
npm run cap:sync
```

### Building the Android APK

Prerequisites: JDK 21 and Android SDK.

```bash
cd android
./gradlew assembleRelease
```

To sign release builds locally, create `.signing/keystore.properties` (already ignored by `.gitignore`):

```properties
storeFile=D:/path/to/uc-care-release.jks
storePassword=YOUR_PASSWORD
keyAlias=uccare
keyPassword=YOUR_PASSWORD
```

For GitHub Actions automated releases, configure these repository secrets:
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

## Medical Disclaimer

UC-Care is designed solely for personal Ulcerative Colitis symptom tracking and clinic communication. It does **not** provide medical diagnosis or treatment advice. Seek urgent medical care for high fever, severe abdominal pain, or heavy bleeding.

## License

[MIT](./LICENSE)

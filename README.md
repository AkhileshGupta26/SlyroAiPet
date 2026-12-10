# SLYRO — The Living 3D AI Companion

SLYRO is a cross-platform (Android, iOS & Web) 3D living AI companion, interactive digital pet, floating-island world, bounded AI agent, and home-screen widget presence.

## Core Features
- **Real-Time 3D Articulated Companion (`Three.js` + `expo-gl`):** Dynamic facial expressions, heart-synced chest core (paired with user heart mood & BPM), flowing cape, hats, glowing headphones, and handheld utilities (`Magic Wand`, `Holo Camera` with live snapshots, `Nebula Guitar` chord jams, and auto-opening `Nebula Umbrella`).
- **Direct 3D Touch & Live Play:**
  - **Tap Once:** Enters Live Play mode, greets `"Hii {userName}!"`, listens for spoken or tapped commands (`"take a photo of me"`, `"dance"`, `"backflip"`, `"spiral flip"`, `"micro duck"`, `"play guitar"`), and settles cleanly back to idle when inactive.
  - **Swipe Up:** One-shot airborne 360° **Backflip**.
  - **Slide Left / Right:** One-shot corkscrew **Spiral Flip**.
  - **Swipe Down:** **Micro-Duck & Spring Hop**.
  - **Gentle Pet / Rapid Pokes / Shake:** Soft affection (`happy` → `shy` → `love`), annoyance escalation (`annoyed` → `angry`), and dizzy recovery.
- **Real-World Environment & Calendar Intelligence:**
  - Live GPS/City weather via Open-Meteo (`apparent_temperature`, wind, humidity, thermal comfort tiers `freezing` → `hot`), 3D rain/snow/storm/heat particles, and thermal micro-animations (cold breath puffs, shivering, warm cocoa vs. hot sweat drop, paw fanning, cyber shades, raincoat & automatic umbrella).
  - Multi-source calendar & occasion engine supporting `.ics` calendar imports, custom birthdays/anniversaries, Android `CalendarContract` native sync, 3-day upcoming reminders, and focus mode.
- **Floating Island World & Android Native Integration:** Switchable rooms, draggable furniture & app portals, music beat dance sync, and **2×2 / 4×2 / 4×4** Android Home Screen Widgets (`modules/slyro-native`).

## Repository Structure
- `mobile/` — React Native + Expo SDK 58 (`TypeScript`, `Expo Router`, `Three.js`, `Gesture Handler`, `expo-dev-client`, and local Kotlin module `modules/slyro-native/`).
- `backend/` — FastAPI + Motor (MongoDB with automatic in-memory fallback), Gemini (`google-genai`) bounded tool-calling agent, Open-Meteo weather cache, and festival service.
- `docs/ARCHITECTURE.md` — System boundaries and technical notes.

## Quick Start (Local Development & Launch)

### 1. FastAPI Backend
```powershell
cd backend
copy .env.example .env   # add GEMINI_API_KEY and optional MONGODB_URI
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Verify backend tests:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 2. Mobile & Web Client
```powershell
cd mobile
copy .env.example .env   # set EXPO_PUBLIC_API_URL (http://localhost:8000 for web, http://10.0.2.2:8000 for Android emulator)
.\node_modules\.bin\tsc.cmd --noEmit
npm test
.\node_modules\.bin\expo.cmd start --web --port 8081
```
Build static/server web deployment bundle:
```powershell
cd mobile
.\node_modules\.bin\expo.cmd export --platform web
```

### 3. Production Android APK / Play Store AAB (EAS)
```powershell
cd mobile
npx eas login
npx eas build --platform android --profile preview      # Internal APK
npx eas build --platform android --profile production   # Play Store AAB
```

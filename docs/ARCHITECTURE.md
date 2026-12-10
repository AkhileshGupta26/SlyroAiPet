# SLYRO — Architecture & Implementation Blueprint

## Monorepo Layout
- `mobile/` — React Native + Expo (TypeScript, Expo Router under `src/`, Development Builds via `expo-dev-client`, local Kotlin modules in `modules/slyro-native/`).
- `backend/` — FastAPI (Python async API, MongoDB via Motor, Gemini API via `google-genai`, Open-Meteo weather cache, festival calendar engine).
- `docs/` — Architecture notes, contracts, and API schemas.

## Core Design Principles
1. **Local-First Pet Life:** Routine emotions, idle behaviors, sleep cycles, and tactile touch reactions (soft vs. hard touch) run locally in the client state machine with zero LLM calls.
2. **Bounded AI Agent:** Gemini runs only on user interaction and returns structured intent + allowlisted tool calls (`set_timer`, `create_reminder`, `create_note`, `get_weather`, `open_app_portal`, `trigger_magic_spell`, `play_instrument`, `save_memory`). Sensitive actions require explicit user confirmation.
3. **Offline vs. Online Boundary:**
   - **Offline:** Character animations, touch physics, wearables (hat, headphones, wand), island customization, built-in instruments, cached portals, and home-screen widgets.
   - **Online:** AI conversation, weather updates, Spotify Web API metadata, cloud backup/sync.
4. **User-Controlled Memory:** All persistent memories are explicitly viewable, editable, and deletable by the user.

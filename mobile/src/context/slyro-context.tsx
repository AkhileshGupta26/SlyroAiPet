import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CompanionRuntimeState,
  createInitialRuntimeState,
  parseLiveVoiceCommand,
  transitionPetState,
} from '@/engine/emotion-state-machine';
import {
  EnvironmentAdaptationResult,
  ProactiveCheckIn,
  WEATHER_SIMULATION_PRESETS,
  buildProactiveCheckIn,
  parseIcsEvents,
  resolveEnvironmentAdaptation,
} from '@/engine/environment-engine';
import { detectUserHeartMoodFromText, getHeartResonance } from '@/engine/heart-bond';
import { INSTRUMENT_NOTES } from '@/engine/music-engine';
import { BackendContextSummary, MemoryRecord, slyroApi } from '@/services/api';
import {
  CITY_PRESETS,
  getDeviceBatterySnapshot,
  getLiveBrowserOrDeviceCoords,
  mapBackendWeatherToEnvironment,
  syncDeviceCalendarEvents,
} from '@/services/environment-sources';
import { nativeBridge } from '@/services/native-bridge';
import { playInstrumentTone, playWeatherCue } from '@/services/sound-synth';
import { speakAsSlyro, stopSlyroSpeech } from '@/services/voice-service';
import type {
  AgentToolCall,
  AppPortal,
  CharacterGesture,
  CompanionProfile,
  EnvironmentWeather,
  EquippedWearables,
  FestivalTheme,
  InstrumentType,
  IslandRoom,
  SlyroEmotion,
  SpecialCalendarDate,
  SpecialMove,
  TouchIntensity,
  UserHeartMood,
  UtilityItem,
  WearableSlot,
  WorldDecoration,
} from '@/types/slyro';

const STORAGE_KEY = 'slyro.companion.v1';
const USER_ID = 'local-user';

export interface ChatBubble {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  toolCalls?: AgentToolCall[];
}

interface PersistedSlyroStore {
  onboarded: boolean;
  profile: CompanionProfile;
  decorations?: WorldDecoration[];
  portals: AppPortal[];
  memories: MemoryRecord[];
  autoAdaptGear?: boolean;
  specialDates?: SpecialCalendarDate[];
  selectedCityId?: string | null;
  capturedPhotos?: string[];
}

const DEFAULT_PROFILE: CompanionProfile = {
  id: 'default',
  name: 'Slyro',
  userName: 'Friend',
  appearance: 'nebula_purple',
  emotion: 'idle',
  energy: 85,
  affection: 72,
  level: 1,
  wearables: {
    hat: null,
    headphones: null,
    wand: 'starlight_wand',
    outfit: null,
    utility: 'wand',
  },
  activeRoom: 'island_hub',
  activeFestival: 'none',
  birthdayISO: null,
};

interface SlyroContextValue {
  hydrated: boolean;
  onboarded: boolean;
  profile: CompanionProfile;
  runtime: CompanionRuntimeState;
  decorations: WorldDecoration[];
  portals: AppPortal[];
  memories: MemoryRecord[];
  chatMessages: ChatBubble[];
  capturedPhotos: string[];
  isThinking: boolean;
  voiceEnabled: boolean;
  toggleVoice: () => void;
  contextSummary: BackendContextSummary | null;
  environmentWeather: EnvironmentWeather | null;
  environmentAdaptation: EnvironmentAdaptationResult;
  proactiveCheckIn: ProactiveCheckIn;
  effectiveWearables: EquippedWearables;
  autoAdaptGear: boolean;
  toggleAutoAdaptGear: () => void;
  specialDates: SpecialCalendarDate[];
  addSpecialDate: (
    title: string,
    monthDay: string,
    kind?: SpecialCalendarDate['kind']
  ) => boolean;
  removeSpecialDate: (id: string) => void;
  importCalendarIcs: (icsText: string) => number;
  syncDeviceCalendar: () => Promise<{ count: number; supported: boolean }>;
  selectedCityId: string | null;
  selectCityPreset: (presetId: string | null) => Promise<void>;
  refreshLiveEnvironment: () => Promise<void>;
  simulateWeatherPreset: (presetId: string) => void;
  completeArrival: (opts: {
    name: string;
    userName?: string;
    appearance: CompanionProfile['appearance'];
    birthdayISO: string | null;
  }) => Promise<void>;
  isLiveSession: boolean;
  setUserName: (userName: string) => void;
  handleTouch: (intensity: TouchIntensity) => void;
  handleCharacterGesture: (gesture: CharacterGesture) => void;
  executeLiveCommand: (rawText: string) => Promise<boolean>;
  endLiveSession: () => void;
  setEmotionManual: (emotion: SlyroEmotion) => void;
  equipWearable: (slot: WearableSlot, itemId: string | null) => void;
  setUtility: (utility: UtilityItem) => void;
  snapPhoto: () => void;
  addCapturedPhoto: (uri: string) => void;
  removeCapturedPhoto: (index: number) => void;
  performCareAction: () => void;
  performGuitarJam: () => void;
  setRoom: (room: IslandRoom) => void;
  setFestival: (festival: FestivalTheme) => void;
  castSpell: (spellId: string) => void;
  triggerSpecialMove: (move: Exclude<SpecialMove, 'none'>) => void;
  setUserHeartMood: (mood: UserHeartMood) => void;
  pulseHeartSync: () => void;
  playInstrument: (instrument: InstrumentType) => void;
  setMusicPlaying: (playing: boolean, bpm?: number) => void;
  sendMessage: (text: string) => Promise<void>;
  resolveToolCall: (call: AgentToolCall, approved: boolean) => Promise<void>;
  approveMemory: (id: string) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
  setPortals: (portals: AppPortal[]) => void;
  addDecoration: (itemType: string, label: string) => void;
  moveDecoration: (id: string, x: number, y: number) => void;
  removeDecoration: (id: string) => void;
  movePortal: (id: string, x: number, y: number) => void;
  resetOnboarding: () => Promise<void>;
}

const GLOBAL_CTX_KEY = '__SLYRO_COMPANION_CONTEXT__';
const globalStore = globalThis as unknown as Record<
  string,
  React.Context<SlyroContextValue | null> | undefined
>;
const SlyroContext: React.Context<SlyroContextValue | null> =
  globalStore[GLOBAL_CTX_KEY] ??
  (globalStore[GLOBAL_CTX_KEY] = createContext<SlyroContextValue | null>(null));

export function SlyroProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [profile, setProfile] = useState<CompanionProfile>(DEFAULT_PROFILE);
  const [runtime, setRuntime] = useState<CompanionRuntimeState>(() =>
    createInitialRuntimeState()
  );
  const [decorations, setDecorations] = useState<WorldDecoration[]>([
    {
      id: 'starter-moon-lamp',
      itemType: 'moon_lamp',
      label: 'Moon Lamp',
      room: 'island_hub',
      x: 0.2,
      y: 0.72,
    },
  ]);
  const [portals, setPortalsState] = useState<AppPortal[]>([]);
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatBubble[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: "Hey, I'm Slyro! Pet me gently, poke me if you dare, or ask me to cast a festival spell!",
    },
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [contextSummary, setContextSummary] =
    useState<BackendContextSummary | null>(null);
  const [autoAdaptGear, setAutoAdaptGear] = useState(true);
  const [specialDates, setSpecialDates] = useState<SpecialCalendarDate[]>([]);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [environmentWeather, setEnvironmentWeather] =
    useState<EnvironmentWeather | null>(null);
  const [batteryStatus, setBatteryStatus] = useState<{
    levelPercent: number | null;
    isCharging: boolean;
  }>({ levelPercent: null, isCharging: false });
  const [isLiveSession, setIsLiveSession] = useState(false);
  const [manualUtilityUntil, setManualUtilityUntil] = useState(0);
  const coordsRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const liveInactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLiveSessionRef = useRef(false);
  isLiveSessionRef.current = isLiveSession;

  useEffect(() => {
    if (manualUtilityUntil <= 0) return;
    const remainingMs = manualUtilityUntil - Date.now();
    if (remainingMs <= 0) {
      setManualUtilityUntil(0);
      return;
    }
    const timer = setTimeout(() => setManualUtilityUntil(0), remainingMs + 50);
    return () => clearTimeout(timer);
  }, [manualUtilityUntil]);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      if (prev) stopSlyroSpeech();
      return !prev;
    });
  }, []);

  const toggleAutoAdaptGear = useCallback(() => {
    setAutoAdaptGear((prev) => !prev);
  }, []);

  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleSettle = useCallback((delayMs: number = 4200) => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      setRuntime((prev) => {
        const settled = transitionPetState(prev, {
          type: 'SETTLE',
          localHour: new Date().getHours(),
          nowMs: Date.now(),
        });
        if (isLiveSessionRef.current && settled.emotion !== 'sleeping') {
          return {
            ...settled,
            emotion: 'happy',
            statusMessage: prev.statusMessage,
          };
        }
        return settled;
      });
    }, delayMs);
  }, []);

  const bumpLiveSessionTimer = useCallback(() => {
    setIsLiveSession(true);
    if (liveInactivityTimerRef.current) {
      clearTimeout(liveInactivityTimerRef.current);
    }
    liveInactivityTimerRef.current = setTimeout(() => {
      setIsLiveSession(false);
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'SETTLE',
          localHour: new Date().getHours(),
          nowMs: Date.now(),
        })
      );
    }, 15_000);
  }, []);

  const endLiveSession = useCallback(() => {
    if (liveInactivityTimerRef.current) {
      clearTimeout(liveInactivityTimerRef.current);
      liveInactivityTimerRef.current = null;
    }
    setIsLiveSession(false);
    setRuntime((prev) =>
      transitionPetState(prev, {
        type: 'SETTLE',
        localHour: new Date().getHours(),
        nowMs: Date.now(),
      })
    );
  }, []);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      if (liveInactivityTimerRef.current) {
        clearTimeout(liveInactivityTimerRef.current);
      }
    };
  }, []);

  // Load persisted offline store immediately
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as PersistedSlyroStore;
          setOnboarded(Boolean(parsed.onboarded));
          if (parsed.profile) setProfile(parsed.profile);
          if (Array.isArray(parsed.decorations)) setDecorations(parsed.decorations);
          if (Array.isArray(parsed.portals)) setPortalsState(parsed.portals);
          if (Array.isArray(parsed.memories)) setMemories(parsed.memories);
          if (typeof parsed.autoAdaptGear === 'boolean') {
            setAutoAdaptGear(parsed.autoAdaptGear);
          }
          if (Array.isArray(parsed.specialDates)) {
            setSpecialDates(parsed.specialDates);
          }
          if (parsed.selectedCityId !== undefined) {
            setSelectedCityId(parsed.selectedCityId);
          }
          if (Array.isArray(parsed.capturedPhotos)) {
            setCapturedPhotos(parsed.capturedPhotos);
          }
        }
      } catch {
        // Ignore storage read errors and use defaults
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist offline store whenever core companion state changes
  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedSlyroStore = {
      onboarded,
      profile,
      decorations,
      portals,
      memories,
      autoAdaptGear,
      specialDates,
      selectedCityId,
      capturedPhotos,
    };
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [
    hydrated,
    onboarded,
    profile,
    decorations,
    portals,
    memories,
    autoAdaptGear,
    specialDates,
    selectedCityId,
    capturedPhotos,
  ]);

  // Background context refresh (GPS/City weather + festival) — fails silently offline
  const refreshContextForCoords = useCallback(
    async (
      coords: { latitude: number; longitude: number } | null,
      cityLabel?: string
    ) => {
      coordsRef.current = coords;
      try {
        const ctx = await slyroApi.fetchContext(USER_ID, coords);
        setContextSummary(ctx);
        setEnvironmentWeather(mapBackendWeatherToEnvironment(ctx.weather, cityLabel));
        if (ctx.festival.theme !== 'none') {
          setRuntime((prev) =>
            transitionPetState(prev, {
              type: 'FESTIVAL',
              festival: ctx.festival.theme,
              nowMs: Date.now(),
            })
          );
        }
      } catch {
        // Offline or unreachable backend; keep current environment state
      }
    },
    []
  );

  const refreshLiveEnvironment = useCallback(async () => {
    const preset = selectedCityId
      ? CITY_PRESETS.find((c) => c.id === selectedCityId)
      : null;
    if (preset) {
      await refreshContextForCoords(
        { latitude: preset.latitude, longitude: preset.longitude },
        preset.label
      );
      return;
    }
    const gps = await getLiveBrowserOrDeviceCoords();
    if (gps) {
      await refreshContextForCoords(gps, 'Live Location');
    } else {
      await refreshContextForCoords(null);
    }
  }, [refreshContextForCoords, selectedCityId]);

  const selectCityPreset = useCallback(
    async (presetId: string | null) => {
      setSelectedCityId(presetId);
      if (!presetId) {
        const gps = await getLiveBrowserOrDeviceCoords();
        await refreshContextForCoords(gps, gps ? 'Live Location' : undefined);
        return;
      }
      const preset = CITY_PRESETS.find((c) => c.id === presetId);
      if (preset) {
        await refreshContextForCoords(
          { latitude: preset.latitude, longitude: preset.longitude },
          preset.label
        );
      }
    },
    [refreshContextForCoords]
  );

  const simulateWeatherPreset = useCallback(
    (presetId: string) => {
      const preset = WEATHER_SIMULATION_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setManualUtilityUntil(0);
      setEnvironmentWeather(preset.weather);
      setRuntime((prev) => ({
        ...prev,
        statusMessage: preset.weather.petReaction,
      }));
      if (voiceEnabled) {
        if (preset.weather.condition === 'rain' || preset.weather.condition === 'storm') {
          void playWeatherCue('rain');
        } else if (preset.weather.condition === 'snow') {
          void playWeatherCue('snow');
        } else if (preset.weather.thermalFeeling === 'hot') {
          void playWeatherCue('hot');
        }
      }
    },
    [voiceEnabled]
  );

  const syncDeviceCalendar = useCallback(async () => {
    const res = await syncDeviceCalendarEvents(14);
    if (res.events.length > 0) {
      setSpecialDates((prev) => {
        const nonDevice = prev.filter((item) => item.source !== 'device_calendar');
        return [...res.events, ...nonDevice].slice(0, 35);
      });
    }
    return { count: res.events.length, supported: res.supported };
  }, []);

  const addSpecialDate = useCallback(
    (
      title: string,
      monthDay: string,
      kind: SpecialCalendarDate['kind'] = 'birthday'
    ): boolean => {
      const clean = title.trim();
      const parts = monthDay.trim().match(/^(\d{1,2})[-/](\d{1,2})$/);
      if (!clean || !parts) return false;
      const monthNum = Number(parts[1]);
      const dayNum = Number(parts[2]);
      if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) {
        return false;
      }
      const normalized = `${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      setSpecialDates((prev) => [
        {
          id: `date-${Date.now()}`,
          title: clean,
          monthDay: normalized,
          kind,
          source: 'user',
        },
        ...prev,
      ]);
      return true;
    },
    []
  );

  const removeSpecialDate = useCallback((id: string) => {
    setSpecialDates((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const importCalendarIcs = useCallback((icsText: string) => {
    const parsed = parseIcsEvents(icsText);
    if (parsed.length > 0) {
      setSpecialDates((prev) => [...parsed, ...prev].slice(0, 30));
    }
    return parsed.length;
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void refreshLiveEnvironment();
    void getDeviceBatterySnapshot().then(setBatteryStatus);
    void slyroApi
      .listMemories(USER_ID)
      .then((serverMemories) => {
        if (Array.isArray(serverMemories) && serverMemories.length > 0) {
          setMemories((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            const merged = [...prev];
            serverMemories.forEach((sm) => {
              if (!seen.has(sm.id)) merged.push(sm);
            });
            return merged;
          });
        }
      })
      .catch(() => undefined);
  }, [hydrated, refreshLiveEnvironment]);

  const environmentAdaptation = useMemo(() => {
    const preserveRecentUtility = Date.now() < manualUtilityUntil;
    return resolveEnvironmentAdaptation({
      baseWearables: profile.wearables,
      weather: environmentWeather,
      festival:
        profile.activeFestival !== 'none'
          ? profile.activeFestival
          : contextSummary?.festival.theme ?? 'none',
      festivalName: contextSummary?.festival.name ?? null,
      specialDates,
      userBirthdayISO: profile.birthdayISO,
      autoAdaptGear,
      preserveRecentUtility,
    });
  }, [
    autoAdaptGear,
    contextSummary?.festival.name,
    contextSummary?.festival.theme,
    environmentWeather,
    manualUtilityUntil,
    profile.activeFestival,
    profile.birthdayISO,
    profile.wearables,
    specialDates,
  ]);

  const effectiveWearables = environmentAdaptation.effectiveWearables;

  const proactiveCheckIn = useMemo(
    () =>
      buildProactiveCheckIn({
        adaptation: environmentAdaptation,
        batteryPercent: batteryStatus.levelPercent,
        isCharging: batteryStatus.isCharging,
      }),
    [batteryStatus.isCharging, batteryStatus.levelPercent, environmentAdaptation]
  );

  // Keep Android home-screen widgets synced whenever Slyro's state changes
  useEffect(() => {
    if (!hydrated) return;
    nativeBridge.syncWidgetState({
      petName: profile.name,
      emotion: runtime.emotion,
      statusMessage: runtime.statusMessage,
      weatherText:
        environmentAdaptation.briefLine ||
        contextSummary?.weather.description ||
        'Floating Island Sky',
      festival:
        profile.activeFestival !== 'none'
          ? profile.activeFestival
          : environmentAdaptation.matchedFestival,
    });
  }, [
    hydrated,
    profile.name,
    profile.activeFestival,
    runtime.emotion,
    runtime.statusMessage,
    contextSummary?.weather.description,
    environmentAdaptation.briefLine,
    environmentAdaptation.matchedFestival,
  ]);

  useEffect(() => {
    if (
      autoAdaptGear &&
      environmentAdaptation.matchedFestival === 'birthday' &&
      profile.activeFestival === 'none'
    ) {
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'FESTIVAL',
          festival: 'birthday',
          nowMs: Date.now(),
        })
      );
    }
  }, [
    autoAdaptGear,
    environmentAdaptation.matchedFestival,
    profile.activeFestival,
  ]);

  // Periodic local-only pet tick (no AI calls)
  useEffect(() => {
    const interval = setInterval(() => {
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'TICK',
          localHour: new Date().getHours(),
          nowMs: Date.now(),
        })
      );
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  const completeArrival = useCallback(
    async ({
      name,
      userName,
      appearance,
      birthdayISO,
    }: {
      name: string;
      userName?: string;
      appearance: CompanionProfile['appearance'];
      birthdayISO: string | null;
    }) => {
      const cleanName = name.trim() || 'Slyro';
      const cleanUser = userName?.trim() || 'Friend';
      setProfile((prev) => ({
        ...prev,
        name: cleanName,
        userName: cleanUser,
        appearance,
        birthdayISO,
      }));
      setOnboarded(true);
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'CAST_SPELL',
          spell: 'starlight_spark',
          nowMs: Date.now(),
        })
      );
      scheduleSettle(3500);
      void slyroApi
        .patchCompanion(USER_ID, {
          name: cleanName,
          appearance,
          birthday_iso: birthdayISO,
        })
        .catch(() => undefined);
    },
    [scheduleSettle]
  );

  const setUserName = useCallback((userName: string) => {
    setProfile((prev) => ({
      ...prev,
      userName: userName.trim() || 'Friend',
    }));
  }, []);

  const handleTouch = useCallback(
    (intensity: TouchIntensity) => {
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'TOUCH',
          intensity,
          nowMs: Date.now(),
        })
      );
      scheduleSettle(4000);
    },
    [scheduleSettle]
  );

  const setEmotionManual = useCallback(
    (emotion: SlyroEmotion) => {
      if (isLiveSession && emotion !== 'sleeping') {
        bumpLiveSessionTimer();
      }
      setRuntime((prev) => ({
        ...prev,
        emotion,
        lastInteractionAt: Date.now(),
        statusMessage: `Expressing "${emotion.replace('_', ' ')}"`,
      }));
      if (emotion !== 'sleeping' && emotion !== 'idle') {
        scheduleSettle(5000);
      }
    },
    [bumpLiveSessionTimer, isLiveSession, scheduleSettle]
  );

  const equipWearable = useCallback((slot: WearableSlot, itemId: string | null) => {
    setProfile((prev) => {
      const nextWearables = {
        ...prev.wearables,
        [slot]:
          itemId ??
          (slot === 'wand'
            ? 'starlight_wand'
            : slot === 'utility'
              ? 'wand'
              : null),
      };
      void slyroApi
        .patchCompanion(USER_ID, { wearables: nextWearables })
        .catch(() => undefined);
      return { ...prev, wearables: nextWearables };
    });
  }, []);

  const setUtility = useCallback(
    (utility: UtilityItem) => {
      setManualUtilityUntil(utility === 'umbrella' ? 0 : Date.now() + 18_000);
      equipWearable('utility', utility);
    },
    [equipWearable]
  );

  const snapPhoto = useCallback(() => {
    setManualUtilityUntil(Date.now() + 15_000);
    setProfile((prev) => ({
      ...prev,
      wearables: { ...prev.wearables, utility: 'camera' },
    }));
    setRuntime((prev) =>
      transitionPetState(prev, { type: 'SNAP_PHOTO', nowMs: Date.now() })
    );
    scheduleSettle(3800);
  }, [scheduleSettle]);

  const addCapturedPhoto = useCallback((uri: string) => {
    setCapturedPhotos((prev) => [uri, ...prev].slice(0, 8));
  }, []);

  const removeCapturedPhoto = useCallback((index: number) => {
    setCapturedPhotos((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  const performCareAction = useCallback(() => {
    const action = proactiveCheckIn.careAction;
    const isCelebrate = action === 'celebrate';
    const nextEmotion: SlyroEmotion = isCelebrate ? 'celebrating' : 'love';
    const spell = isCelebrate ? 'birthday_confetti_burst' : 'starlight_spark';
    const msg =
      action === 'warm_tea'
        ? 'Sipping warm magical cocoa together — so cozy!'
        : action === 'cool_mist'
          ? 'Refreshing starlight mist! That cooled us right down!'
          : action === 'cozy_charge'
            ? 'Sending an energy hug while your device charges!'
            : isCelebrate
              ? 'Happy celebration! Throwing starlight confetti for you!'
              : 'Yum! Crunch-sparkle starlight treat boosted my energy!';

    setRuntime((prev) => ({
      ...prev,
      emotion: nextEmotion,
      energy: Math.min(100, prev.energy + 8),
      affection: Math.min(100, prev.affection + 4),
      activeSpell: spell,
      lastInteractionAt: Date.now(),
      statusMessage: msg,
    }));
    if (voiceEnabled) {
      speakAsSlyro(msg);
      if (isCelebrate) {
        void playWeatherCue('birthday');
      }
    }
    scheduleSettle(4200);
  }, [proactiveCheckIn.careAction, scheduleSettle, voiceEnabled]);

  const performGuitarJam = useCallback(() => {
    setManualUtilityUntil(Date.now() + 15_000);
    setProfile((prev) => ({
      ...prev,
      wearables: { ...prev.wearables, utility: 'guitar' },
    }));
    setRuntime((prev) =>
      transitionPetState(prev, {
        type: 'PLAY_INSTRUMENT',
        instrument: 'guitar',
        nowMs: Date.now(),
      })
    );
    const notes = INSTRUMENT_NOTES.guitar;
    [0, 2, 3, 4].forEach((noteIdx, step) => {
      setTimeout(() => {
        void playInstrumentTone('guitar', notes[noteIdx].freqHz, 260);
      }, step * 210);
    });
    scheduleSettle(4500);
  }, [scheduleSettle]);

  const setRoom = useCallback((room: IslandRoom) => {
    setProfile((prev) => ({ ...prev, activeRoom: room }));
  }, []);

  const setFestival = useCallback(
    (festival: FestivalTheme) => {
      setProfile((prev) => ({ ...prev, activeFestival: festival }));
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'FESTIVAL',
          festival,
          nowMs: Date.now(),
        })
      );
      void slyroApi
        .patchCompanion(USER_ID, { active_festival: festival })
        .catch(() => undefined);
      if (festival !== 'none') {
        scheduleSettle(6000);
      }
    },
    [scheduleSettle]
  );

  const castSpell = useCallback(
    (spellId: string) => {
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'CAST_SPELL',
          spell: spellId,
          nowMs: Date.now(),
        })
      );
      scheduleSettle(4500);
    },
    [scheduleSettle]
  );

  const triggerSpecialMove = useCallback(
    (move: Exclude<SpecialMove, 'none'>) => {
      if (isLiveSession) bumpLiveSessionTimer();
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'SPECIAL_MOVE',
          move,
          nowMs: Date.now(),
        })
      );
      const isOneShot =
        move === 'backflip' ||
        move === 'spin_jump' ||
        move === 'spiral_flip_left' ||
        move === 'spiral_flip_right' ||
        move === 'micro_duck';
      scheduleSettle(isOneShot ? 1250 : 4500);
    },
    [bumpLiveSessionTimer, isLiveSession, scheduleSettle]
  );

  const handleCharacterGesture = useCallback(
    (gesture: CharacterGesture) => {
      const ownerName = profile.userName?.trim() || 'Friend';
      if (gesture === 'single_tap') {
        bumpLiveSessionTimer();
        setRuntime((prev) =>
          transitionPetState(prev, {
            type: 'LIVE_GREETING',
            userName: ownerName,
            nowMs: Date.now(),
          })
        );
        if (voiceEnabled) {
          speakAsSlyro(
            `Hii ${ownerName}! Want me to take a photo of you, dance, or do a flip?`
          );
        }
        return;
      }

      if (gesture === 'swipe_up') {
        if (isLiveSession) bumpLiveSessionTimer();
        triggerSpecialMove('backflip');
        return;
      }

      if (gesture === 'swipe_left') {
        if (isLiveSession) bumpLiveSessionTimer();
        triggerSpecialMove('spiral_flip_left');
        return;
      }

      if (gesture === 'swipe_right') {
        if (isLiveSession) bumpLiveSessionTimer();
        triggerSpecialMove('spiral_flip_right');
        return;
      }

      if (gesture === 'swipe_down') {
        if (isLiveSession) bumpLiveSessionTimer();
        triggerSpecialMove('micro_duck');
        return;
      }

      if (isLiveSession) bumpLiveSessionTimer();
      handleTouch(gesture === 'poke_hard' ? 'hard' : 'soft');
    },
    [
      bumpLiveSessionTimer,
      handleTouch,
      isLiveSession,
      profile.userName,
      triggerSpecialMove,
      voiceEnabled,
    ]
  );

  const setUserHeartMood = useCallback(
    (mood: UserHeartMood) => {
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'USER_HEART_FEELING',
          mood,
          resonance: getHeartResonance(mood, prev.affection),
          nowMs: Date.now(),
        })
      );
      scheduleSettle(6500);
    },
    [scheduleSettle]
  );

  const pulseHeartSync = useCallback(() => {
    setRuntime((prev) =>
      transitionPetState(prev, {
        type: 'HEART_SYNC',
        nowMs: Date.now(),
      })
    );
    scheduleSettle(6000);
  }, [scheduleSettle]);

  const playInstrument = useCallback(
    (instrument: InstrumentType) => {
      if (instrument === 'guitar') {
        setProfile((prev) => ({
          ...prev,
          wearables: { ...prev.wearables, utility: 'guitar' },
        }));
      }
      setRuntime((prev) =>
        transitionPetState(prev, {
          type: 'PLAY_INSTRUMENT',
          instrument,
          nowMs: Date.now(),
        })
      );
      scheduleSettle(5000);
    },
    [scheduleSettle]
  );

  const setMusicPlaying = useCallback((playing: boolean, bpm?: number) => {
    setRuntime((prev) =>
      transitionPetState(prev, {
        type: 'MUSIC',
        playing,
        bpm,
        nowMs: Date.now(),
      })
    );
  }, []);

  const executeLiveCommand = useCallback(
    async (rawText: string): Promise<boolean> => {
      const trimmed = rawText.trim();
      if (!trimmed) return false;
      const action = parseLiveVoiceCommand(trimmed);
      if (!action) {
        return false;
      }

      const ownerName = profile.userName?.trim() || 'Friend';
      bumpLiveSessionTimer();

      let reply = '';
      if (action === 'take_photo') {
        snapPhoto();
        reply = `Say cheese, ${ownerName}! Snapping a 3D photo of us!`;
      } else if (action === 'dance') {
        setEmotionManual('dancing');
        reply = `Let's dance together, ${ownerName}!`;
      } else if (action === 'backflip') {
        triggerSpecialMove('backflip');
        reply = `Check out this airborne backflip, ${ownerName}!`;
      } else if (action === 'spiral_flip') {
        triggerSpecialMove('spiral_flip_right');
        reply = `Executing a corkscrew spiral flip, ${ownerName}!`;
      } else if (action === 'micro_duck') {
        triggerSpecialMove('micro_duck');
        reply = `Quick micro-duck & hop, ${ownerName}!`;
      } else if (action === 'moonwalk') {
        triggerSpecialMove('moonwalk');
        reply = `Sliding smoothly across the sky island!`;
      } else if (action === 'guitar') {
        performGuitarJam();
        reply = `Rocking a Nebula Guitar chord jam for you, ${ownerName}!`;
      } else if (action === 'sleep') {
        endLiveSession();
        setEmotionManual('sleeping');
        reply = `Goodnight ${ownerName}... curling up for a cozy nap.`;
      } else {
        castSpell('starlight_spark');
        reply = `Casting starlight sparks just for you, ${ownerName}!`;
      }

      setChatMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', text: trimmed },
        { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
      ]);
      if (voiceEnabled) {
        speakAsSlyro(reply);
      }
      return true;
    },
    [
      bumpLiveSessionTimer,
      castSpell,
      endLiveSession,
      performGuitarJam,
      profile.userName,
      setEmotionManual,
      snapPhoto,
      triggerSpecialMove,
      voiceEnabled,
    ]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const handledLive = await executeLiveCommand(trimmed);
      if (handledLive) return;
      if (isLiveSession) bumpLiveSessionTimer();

      const userBubble: ChatBubble = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };
      setChatMessages((prev) => [...prev, userBubble]);
      setIsThinking(true);
      const detectedMood = detectUserHeartMoodFromText(trimmed);
      const effectiveHeartMood = detectedMood ?? runtime.userHeartMood;
      if (detectedMood) {
        setRuntime((prev) =>
          transitionPetState(prev, {
            type: 'USER_HEART_FEELING',
            mood: detectedMood,
            resonance: getHeartResonance(detectedMood, prev.affection),
            nowMs: Date.now(),
          })
        );
      } else {
        setRuntime((prev) =>
          transitionPetState(prev, { type: 'AI_THINKING', nowMs: Date.now() })
        );
      }

      try {
        const history = chatMessages
          .slice(-6)
          .map((m) => ({ role: m.role, text: m.text }));
        const upcomingSummary = environmentAdaptation.upcomingOccasions.map(
          (u) => `${u.title} in ${u.daysUntil} day(s)`
        );
        const calendarContextStr = [
          environmentAdaptation.activeOccasionLabel,
          ...upcomingSummary,
        ]
          .filter(Boolean)
          .join('; ')
          .slice(0, 230);
        const res = await slyroApi.chat(
          USER_ID,
          trimmed,
          history,
          effectiveHeartMood,
          coordsRef.current,
          calendarContextStr || null
        );

        setRuntime((prev) =>
          transitionPetState(prev, {
            type: 'AI_RESPONSE',
            emotion: res.emotion,
            spell: res.spellEffect,
            nowMs: Date.now(),
          })
        );
        if (res.proposedMemory) {
          setMemories((prev) => [res.proposedMemory!, ...prev]);
        }
        setChatMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: res.replyText,
            toolCalls: res.toolCalls,
          },
        ]);
        if (voiceEnabled) {
          speakAsSlyro(res.replyText);
        }
        scheduleSettle(5000);
      } catch {
        // Offline local fallback so chat never stalls
        const lower = trimmed.toLowerCase();
        const isMagic = lower.includes('magic') || lower.includes('holi') || lower.includes('diwali');
        const isTodayQuery =
          lower.includes('today') ||
          lower.includes('calendar') ||
          lower.includes('weather');
        const reply = isMagic
          ? 'Offline magic mode! Waves my wand and scatters electric-blue sparks!'
          : isTodayQuery
            ? `Today looks like ${environmentAdaptation.briefLine}!`
            : "I'm currently in offline island mode, so we can still play, touch, dress up, and jam on instruments!";
        setRuntime((prev) =>
          transitionPetState(prev, {
            type: 'AI_RESPONSE',
            emotion: isMagic ? 'casting_magic' : 'happy',
            spell: isMagic ? 'starlight_spark' : null,
            nowMs: Date.now(),
          })
        );
        setChatMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: reply },
        ]);
        if (voiceEnabled) {
          speakAsSlyro(reply);
        }
        scheduleSettle(4000);
      } finally {
        setIsThinking(false);
      }
    },
    [
      bumpLiveSessionTimer,
      chatMessages,
      environmentAdaptation.activeOccasionLabel,
      environmentAdaptation.briefLine,
      environmentAdaptation.upcomingOccasions,
      executeLiveCommand,
      isLiveSession,
      runtime.userHeartMood,
      scheduleSettle,
      voiceEnabled,
    ]
  );

  const resolveToolCall = useCallback(
    async (call: AgentToolCall, approved: boolean) => {
      if (approved) {
        if (call.tool === 'set_timer') {
          const seconds = Number(call.args.seconds ?? 300);
          const label = String(call.args.label ?? 'Slyro Timer');
          nativeBridge.setSystemTimer(seconds, label);
        } else if (call.tool === 'open_app_portal') {
          const pkg = String(call.args.package_name ?? '');
          const appName = String(call.args.app_name ?? '').toLowerCase();
          const matched = portals.find(
            (p) =>
              p.packageName === pkg ||
              (appName && p.label.toLowerCase().includes(appName))
          );
          if (matched || pkg) {
            nativeBridge.launchApp(matched?.packageName ?? pkg);
          }
        }
      }

      try {
        const result = await slyroApi.confirmTool(USER_ID, call, approved);
        setChatMessages((prev) => [
          ...prev,
          {
            id: `tool-${Date.now()}`,
            role: 'assistant',
            text: result.message,
          },
        ]);
        if (approved && call.tool === 'save_memory') {
          const refreshed = await slyroApi.listMemories(USER_ID).catch(() => null);
          if (refreshed) setMemories(refreshed);
        }
      } catch {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `tool-${Date.now()}`,
            role: 'assistant',
            text: approved
              ? `Confirmed ${call.tool.replace('_', ' ')} locally.`
              : 'Action cancelled.',
          },
        ]);
      }
    },
    [portals]
  );

  const approveMemory = useCallback(async (id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: 'approved' } : m))
    );
    void slyroApi.approveMemory(USER_ID, id).catch(() => undefined);
  }, []);

  const deleteMemory = useCallback(async (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
    void slyroApi.deleteMemory(USER_ID, id).catch(() => undefined);
  }, []);

  const addDecoration = useCallback(
    (itemType: string, label: string) => {
      setDecorations((prev) => {
        const next: WorldDecoration[] = [
          ...prev,
          {
            id: `decor-${Date.now()}`,
            itemType,
            label,
            room: profile.activeRoom,
            x: 0.22 + ((prev.length * 0.19) % 0.6),
            y: 0.68,
          },
        ];
        void slyroApi.updateWorld(USER_ID, next, portals).catch(() => undefined);
        return next;
      });
      castSpell('starlight_spark');
    },
    [castSpell, portals, profile.activeRoom]
  );

  const moveDecoration = useCallback(
    (id: string, x: number, y: number) => {
      setDecorations((prev) => {
        const next = prev.map((d) => (d.id === id ? { ...d, x, y } : d));
        void slyroApi.updateWorld(USER_ID, next, portals).catch(() => undefined);
        return next;
      });
    },
    [portals]
  );

  const removeDecoration = useCallback(
    (id: string) => {
      setDecorations((prev) => {
        const next = prev.filter((d) => d.id !== id);
        void slyroApi.updateWorld(USER_ID, next, portals).catch(() => undefined);
        return next;
      });
    },
    [portals]
  );

  const movePortal = useCallback(
    (id: string, x: number, y: number) => {
      setPortalsState((prev) => {
        const next = prev.map((p) => (p.id === id ? { ...p, x, y } : p));
        void slyroApi
          .updateWorld(USER_ID, decorations, next)
          .catch(() => undefined);
        return next;
      });
    },
    [decorations]
  );

  const resetOnboarding = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setOnboarded(false);
    setProfile(DEFAULT_PROFILE);
    setRuntime(createInitialRuntimeState());
  }, []);

  return (
    <SlyroContext.Provider
      value={{
        hydrated,
        onboarded,
        profile,
        runtime,
        decorations,
        portals,
        memories,
        capturedPhotos,
        chatMessages,
        isThinking,
        voiceEnabled,
        toggleVoice,
        contextSummary,
        environmentWeather,
        environmentAdaptation,
        proactiveCheckIn,
        effectiveWearables,
        autoAdaptGear,
        toggleAutoAdaptGear,
        specialDates,
        addSpecialDate,
        removeSpecialDate,
        importCalendarIcs,
        syncDeviceCalendar,
        selectedCityId,
        selectCityPreset,
        refreshLiveEnvironment,
        simulateWeatherPreset,
        completeArrival,
        isLiveSession,
        setUserName,
        handleTouch,
        handleCharacterGesture,
        executeLiveCommand,
        endLiveSession,
        setEmotionManual,
        equipWearable,
        setUtility,
        snapPhoto,
        addCapturedPhoto,
        removeCapturedPhoto,
        performCareAction,
        performGuitarJam,
        setRoom,
        setFestival,
        castSpell,
        triggerSpecialMove,
        setUserHeartMood,
        pulseHeartSync,
        playInstrument,
        setMusicPlaying,
        sendMessage,
        resolveToolCall,
        approveMemory,
        deleteMemory,
        setPortals: setPortalsState,
        addDecoration,
        moveDecoration,
        removeDecoration,
        movePortal,
        resetOnboarding,
      }}>
      {children}
    </SlyroContext.Provider>
  );
}

export function useSlyro(): SlyroContextValue {
  const ctx = useContext(SlyroContext);
  if (!ctx) {
    throw new Error('useSlyro must be used inside SlyroProvider');
  }
  return ctx;
}

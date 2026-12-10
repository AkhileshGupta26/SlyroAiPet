import { Platform } from 'react-native';

import type {
  AgentChatResponse,
  AgentToolCall,
  AppPortal,
  CompanionProfile,
  FestivalTheme,
  SlyroEmotion,
  WorldDecoration,
} from '@/types/slyro';

const DEFAULT_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') || DEFAULT_API_URL;

export interface BackendContextSummary {
  time_of_day: string;
  local_hour: number;
  weather: {
    condition: string;
    temperature_c: number | null;
    apparent_temperature_c?: number | null;
    wind_speed_kmh?: number | null;
    humidity_percent?: number | null;
    thermal_feeling?: string;
    is_day: boolean;
    description: string;
    pet_reaction: string;
    source?: string;
  };
  festival: {
    theme: FestivalTheme;
    name: string | null;
    greeting: string | null;
    suggested_spell: string | null;
  };
}

export interface MemoryRecord {
  id: string;
  category: string;
  content: string;
  status: 'pending' | 'approved';
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      signal: controller.signal,
      ...init,
    });
    if (!response.ok) {
      throw new Error(`API ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const slyroApi = {
  async patchCompanion(
    userId: string,
    patch: Partial<{
      name: string;
      appearance: CompanionProfile['appearance'];
      emotion: SlyroEmotion;
      wearables: CompanionProfile['wearables'];
      active_festival: FestivalTheme;
      birthday_iso: string | null;
    }>
  ) {
    return requestJson<Record<string, unknown>>(`/api/companion/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async fetchContext(
    userId: string,
    coords?: { latitude: number; longitude: number } | null
  ): Promise<BackendContextSummary> {
    const localHour = new Date().getHours();
    const params = new URLSearchParams({ local_hour: String(localHour) });
    if (coords) {
      params.set('latitude', String(coords.latitude));
      params.set('longitude', String(coords.longitude));
    }
    return requestJson<BackendContextSummary>(
      `/api/context/${userId}?${params.toString()}`
    );
  },

  async chat(
    userId: string,
    message: string,
    history: Array<{ role: 'user' | 'assistant'; text: string }>,
    userHeartMood?: string,
    coords?: { latitude: number; longitude: number } | null,
    calendarContext?: string | null
  ): Promise<AgentChatResponse & { proposedMemory?: MemoryRecord | null }> {
    const raw = await requestJson<{
      reply_text: string;
      emotion: SlyroEmotion;
      spell_effect: string | null;
      tool_calls: Array<{
        tool: AgentToolCall['tool'];
        args: Record<string, string | number | boolean>;
        requires_confirmation: boolean;
      }>;
      proposed_memory?: MemoryRecord | null;
    }>('/api/agent/chat', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        message,
        history,
        user_heart_mood: userHeartMood,
        calendar_context: calendarContext ?? null,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        local_hour: new Date().getHours(),
      }),
    });

    return {
      replyText: raw.reply_text,
      emotion: raw.emotion,
      spellEffect: raw.spell_effect,
      toolCalls: raw.tool_calls.map((c) => ({
        tool: c.tool,
        args: c.args,
        requiresConfirmation: c.requires_confirmation,
      })),
      proposedMemory: raw.proposed_memory ?? null,
    };
  },

  async confirmTool(userId: string, toolCall: AgentToolCall, approved: boolean) {
    return requestJson<{ executed: boolean; message: string }>(
      '/api/agent/confirm-tool',
      {
        method: 'POST',
        body: JSON.stringify({
          user_id: userId,
          tool: toolCall.tool,
          args: toolCall.args,
          approved,
        }),
      }
    );
  },

  async listMemories(userId: string): Promise<MemoryRecord[]> {
    return requestJson<MemoryRecord[]>(`/api/memories/${userId}`);
  },

  async approveMemory(userId: string, memoryId: string): Promise<MemoryRecord> {
    return requestJson<MemoryRecord>(`/api/memories/${userId}/${memoryId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'approved' }),
    });
  },

  async deleteMemory(userId: string, memoryId: string): Promise<void> {
    await requestJson(`/api/memories/${userId}/${memoryId}`, {
      method: 'DELETE',
    });
  },

  async updateWorld(
    userId: string,
    decorations: WorldDecoration[],
    portals: AppPortal[]
  ): Promise<void> {
    await requestJson(`/api/world/${userId}`, {
      method: 'PUT',
      body: JSON.stringify({
        decorations: decorations.map((d) => ({
          id: d.id,
          item_type: d.itemType,
          label: d.label,
          room: d.room,
          x: d.x,
          y: d.y,
        })),
        portals: portals.map((p) => ({
          id: p.id,
          package_name: p.packageName,
          label: p.label,
          room: p.room,
          x: p.x,
          y: p.y,
          portal_color: p.portalColor,
        })),
      }),
    });
  },
};

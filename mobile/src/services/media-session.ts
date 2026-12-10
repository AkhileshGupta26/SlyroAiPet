import { selectDanceStyle, type DanceStyle } from '@/engine/music-engine';

export interface PlaybackMetadata {
  isPlaying: boolean;
  trackTitle: string;
  artist: string;
  sourceApp: 'spotify' | 'youtube_music' | 'android_media' | 'simulator';
  bpm: number;
  energy: number;
  danceStyle: DanceStyle;
}

export const DEMO_TRACKS: Array<Omit<PlaybackMetadata, 'isPlaying' | 'danceStyle'>> = [
  {
    trackTitle: 'Midnight Starlight',
    artist: 'Luna Synth',
    sourceApp: 'spotify',
    bpm: 124,
    energy: 0.78,
  },
  {
    trackTitle: 'Rainy Island Lo-Fi',
    artist: 'Cloud Drift',
    sourceApp: 'spotify',
    bpm: 82,
    energy: 0.42,
  },
  {
    trackTitle: 'Electric Comet',
    artist: 'Neon Pulse',
    sourceApp: 'youtube_music',
    bpm: 146,
    energy: 0.92,
  },
];

/**
 * Fetch current playback metadata from Spotify Web API using an authorized
 * user access token. Never assumes unrestricted raw audio stream access.
 */
export async function fetchSpotifyPlaybackMetadata(
  accessToken: string
): Promise<PlaybackMetadata | null> {
  if (!accessToken.trim()) return null;
  const res = await fetch(
    'https://api.spotify.com/v1/me/player/currently-playing',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 204 || !res.ok) return null;
  const data = (await res.json()) as {
    is_playing?: boolean;
    item?: { name?: string; artists?: Array<{ name?: string }> };
  };
  const bpm = 120;
  const energy = 0.7;
  return {
    isPlaying: Boolean(data.is_playing),
    trackTitle: data.item?.name ?? 'Unknown Track',
    artist: data.item?.artists?.[0]?.name ?? 'Spotify Artist',
    sourceApp: 'spotify',
    bpm,
    energy,
    danceStyle: selectDanceStyle(bpm, energy),
  };
}

export function buildSimulatedPlayback(
  preset: (typeof DEMO_TRACKS)[number],
  isPlaying: boolean
): PlaybackMetadata {
  return {
    ...preset,
    isPlaying,
    danceStyle: selectDanceStyle(preset.bpm, preset.energy),
  };
}

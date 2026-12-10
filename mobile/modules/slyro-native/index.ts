import { requireOptionalNativeModule } from 'expo';

export interface InstalledAppInfo {
  packageName: string;
  label: string;
}

export interface NativeMediaPlayback {
  isPlaying: boolean;
  trackTitle: string;
  artist: string;
  packageName: string;
}

export interface NativeCalendarEvent {
  title: string;
  startMs: number;
  monthDay: string;
}

export interface NativeLocationCoords {
  latitude: number;
  longitude: number;
}

export interface WidgetStatePayload {
  petName: string;
  emotion: string;
  statusMessage: string;
  weatherText: string;
  festival: string;
}

interface SlyroNativeModuleType {
  isNativeAvailable(): boolean;
  getInstalledApps(): Promise<InstalledAppInfo[]>;
  launchApp(packageName: string): boolean;
  setSystemTimer(seconds: number, label: string): boolean;
  updateWidgetState(payload: WidgetStatePayload): boolean;
  requestPinWidget(size: 'small' | 'medium' | 'large'): boolean;
  hasNotificationListenerPermission(): boolean;
  openNotificationListenerSettings(): boolean;
  getActiveMediaPlayback(): NativeMediaPlayback | null;
  getUpcomingCalendarEvents(daysAhead: number): Promise<NativeCalendarEvent[]>;
  getLastKnownLocation(): Promise<NativeLocationCoords | null>;
}

export const SlyroNative =
  requireOptionalNativeModule<SlyroNativeModuleType>('SlyroNative');

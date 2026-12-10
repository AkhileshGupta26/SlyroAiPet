import { Linking, PermissionsAndroid, Platform } from 'react-native';

import {
  SlyroNative,
  type InstalledAppInfo,
  type NativeCalendarEvent,
  type NativeLocationCoords,
  type NativeMediaPlayback,
  type WidgetStatePayload,
} from '../../modules/slyro-native';

export type {
  InstalledAppInfo,
  NativeCalendarEvent,
  NativeLocationCoords,
  NativeMediaPlayback,
  WidgetStatePayload,
};

export const nativeBridge = {
  isAvailable(): boolean {
    return Platform.OS === 'android' && Boolean(SlyroNative?.isNativeAvailable());
  },

  async getInstalledApps(): Promise<InstalledAppInfo[]> {
    if (!SlyroNative) return [];
    try {
      return await SlyroNative.getInstalledApps();
    } catch {
      return [];
    }
  },

  launchApp(packageName: string, fallbackUrl?: string): boolean {
    if (SlyroNative) {
      try {
        if (SlyroNative.launchApp(packageName)) return true;
      } catch {
        // Fall through to URL fallback
      }
    }
    if (fallbackUrl) {
      void Linking.openURL(fallbackUrl);
      return true;
    }
    return false;
  },

  setSystemTimer(seconds: number, label: string): boolean {
    if (!SlyroNative) return false;
    try {
      return SlyroNative.setSystemTimer(seconds, label);
    } catch {
      return false;
    }
  },

  syncWidgetState(payload: WidgetStatePayload): boolean {
    if (!SlyroNative) return false;
    try {
      return SlyroNative.updateWidgetState(payload);
    } catch {
      return false;
    }
  },

  requestPinWidget(size: 'small' | 'medium' | 'large'): boolean {
    if (!SlyroNative) return false;
    try {
      return SlyroNative.requestPinWidget(size);
    } catch {
      return false;
    }
  },

  hasMediaListenerPermission(): boolean {
    if (!SlyroNative) return false;
    try {
      return SlyroNative.hasNotificationListenerPermission();
    } catch {
      return false;
    }
  },

  openMediaListenerSettings(): boolean {
    if (!SlyroNative) return false;
    try {
      return SlyroNative.openNotificationListenerSettings();
    } catch {
      return false;
    }
  },

  getActiveMediaPlayback(): NativeMediaPlayback | null {
    if (!SlyroNative) return null;
    try {
      return SlyroNative.getActiveMediaPlayback();
    } catch {
      return null;
    }
  },

  async getDeviceCalendarEvents(
    daysAhead: number = 7
  ): Promise<NativeCalendarEvent[]> {
    if (Platform.OS !== 'android' || !SlyroNative) return [];
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_CALENDAR
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) return [];
      return await SlyroNative.getUpcomingCalendarEvents(daysAhead);
    } catch {
      return [];
    }
  },

  async getDeviceLocation(): Promise<NativeLocationCoords | null> {
    if (Platform.OS !== 'android' || !SlyroNative) return null;
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) return null;
      return await SlyroNative.getLastKnownLocation();
    } catch {
      return null;
    }
  },
};

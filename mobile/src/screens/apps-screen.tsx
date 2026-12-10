import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, Radius, SlyroTokens, Spacing } from '@/constants/theme';
import { useSlyro } from '@/context/slyro-context';
import {
  nativeBridge,
  type InstalledAppInfo,
} from '@/services/native-bridge';
import type { AppPortal } from '@/types/slyro';

const STARTER_PORTAL_PRESETS: Array<{
  label: string;
  packageName: string;
  color: string;
  url: string;
}> = [
  {
    label: 'Spotify',
    packageName: 'com.spotify.music',
    color: '#22C55E',
    url: 'https://open.spotify.com',
  },
  {
    label: 'YouTube',
    packageName: 'com.google.android.youtube',
    color: '#EF4444',
    url: 'https://www.youtube.com',
  },
  {
    label: 'Chrome',
    packageName: 'com.android.chrome',
    color: '#38BDF8',
    url: 'https://www.google.com',
  },
  {
    label: 'Camera',
    packageName: 'com.android.camera',
    color: '#A855F7',
    url: '',
  },
];

export function AppsScreen() {
  const { portals, setPortals, castSpell, profile } = useSlyro();
  const [installedApps, setInstalledApps] = useState<InstalledAppInfo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [scanStatus, setScanStatus] = useState<string | null>(null);

  const isNative = nativeBridge.isAvailable();

  const togglePortal = (
    packageName: string,
    label: string,
    color: string = SlyroTokens.electricBlue
  ) => {
    const exists = portals.some((p) => p.packageName === packageName);
    if (exists) {
      setPortals(portals.filter((p) => p.packageName !== packageName));
      return;
    }
    const next: AppPortal = {
      id: `portal-${Date.now()}`,
      packageName,
      label,
      room: profile.activeRoom,
      x: 0.25 + ((portals.length * 0.2) % 0.6),
      y: 0.4,
      portalColor: color,
    };
    setPortals([...portals, next]);
    castSpell('starlight_spark');
  };

  const handleDiscoverApps = async () => {
    if (!isNative) {
      setScanStatus(
        'Installed Android app discovery requires an Android Development Build (APK). Showing preset portals below.'
      );
      return;
    }
    const apps = await nativeBridge.getInstalledApps();
    setInstalledApps(apps);
    setScanStatus(`Discovered ${apps.length} installed launcher apps.`);
  };

  const filteredApps = installedApps.filter((app) =>
    app.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.topRow}>
          <View style={styles.flex}>
            <Text style={styles.title}>Magical App Portals</Text>
            <Text style={styles.subtitle}>
              Summon portals inside {profile.activeRoom.replace('_', ' ')} and
              launch apps through Slyro.
            </Text>
          </View>
          <Pressable onPress={handleDiscoverApps} style={styles.scanBtn}>
            <Text style={styles.scanBtnText}>Scan Apps</Text>
          </Pressable>
        </View>

        {scanStatus && <Text style={styles.scanStatus}>{scanStatus}</Text>}

        <Text style={styles.sectionTitle}>Active Portals ({portals.length})</Text>
        {portals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No portals summoned yet. Tap any app below to place a magical
              portal on your island.
            </Text>
          </View>
        ) : (
          <View style={styles.portalGrid}>
            {portals.map((portal) => (
              <Pressable
                key={portal.id}
                onPress={() => {
                  const preset = STARTER_PORTAL_PRESETS.find(
                    (p) => p.packageName === portal.packageName
                  );
                  nativeBridge.launchApp(portal.packageName, preset?.url);
                }}
                style={[styles.portalCard, { borderColor: portal.portalColor }]}>
                <View
                  style={[styles.portalOrb, { backgroundColor: portal.portalColor }]}
                />
                <Text style={styles.portalLabel}>{portal.label}</Text>
                <Text style={styles.portalSub}>Tap to launch</Text>
              </Pressable>
            ))}
          </View>
        )}

        {installedApps.length > 0 && (
          <View style={styles.discoveryBox}>
            <Text style={styles.sectionTitle}>
              Device Apps ({filteredApps.length})
            </Text>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Filter installed apps..."
              placeholderTextColor={SlyroTokens.textMuted}
              style={styles.searchInput}
            />
            {filteredApps.slice(0, 20).map((app) => {
              const added = portals.some(
                (p) => p.packageName === app.packageName
              );
              return (
                <Pressable
                  key={app.packageName}
                  onPress={() =>
                    togglePortal(
                      app.packageName,
                      app.label,
                      SlyroTokens.magicPurple
                    )
                  }
                  style={[styles.presetRow, added && styles.presetRowActive]}>
                  <View style={styles.flex}>
                    <Text style={styles.presetTitle}>{app.label}</Text>
                    <Text style={styles.presetPkg}>{app.packageName}</Text>
                  </View>
                  <Text style={styles.presetAction}>
                    {added ? 'Remove' : 'Summon'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <Text style={styles.sectionTitle}>Quick Portal Presets</Text>
        <View style={styles.presetList}>
          {STARTER_PORTAL_PRESETS.map((preset) => {
            const added = portals.some((p) => p.packageName === preset.packageName);
            return (
              <Pressable
                key={preset.packageName}
                onPress={() =>
                  togglePortal(preset.packageName, preset.label, preset.color)
                }
                style={[styles.presetRow, added && styles.presetRowActive]}>
                <View
                  style={[styles.dot, { backgroundColor: preset.color }]}
                />
                <View style={styles.flex}>
                  <Text style={styles.presetTitle}>{preset.label}</Text>
                  <Text style={styles.presetPkg}>{preset.packageName}</Text>
                </View>
                <Text style={styles.presetAction}>
                  {added ? 'Remove' : 'Summon'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: SlyroTokens.bgDeep },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: { color: SlyroTokens.textPrimary, fontSize: 24, fontWeight: '800' },
  subtitle: { color: SlyroTokens.textMuted, fontSize: 12, lineHeight: 18 },
  scanBtn: {
    backgroundColor: SlyroTokens.electricBlue,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  scanBtnText: { color: '#061224', fontSize: 12, fontWeight: '800' },
  scanStatus: { color: SlyroTokens.softLavender, fontSize: 12 },
  sectionTitle: { color: SlyroTokens.softLavender, fontSize: 14, fontWeight: '700' },
  emptyCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
  },
  emptyText: { color: SlyroTokens.textMuted, fontSize: 13 },
  portalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  portalCard: {
    width: '48%',
    backgroundColor: SlyroTokens.bgSurface,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    padding: Spacing.three,
    alignItems: 'center',
    gap: 6,
  },
  portalOrb: { width: 28, height: 28, borderRadius: 14 },
  portalLabel: { color: SlyroTokens.textPrimary, fontSize: 14, fontWeight: '700' },
  portalSub: { color: SlyroTokens.electricBlue, fontSize: 11, fontWeight: '600' },
  discoveryBox: { gap: Spacing.two },
  searchInput: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: SlyroTokens.textPrimary,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontSize: 13,
  },
  presetList: { gap: Spacing.two },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
  },
  presetRowActive: {
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgElevated,
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
  presetTitle: { color: SlyroTokens.textPrimary, fontSize: 14, fontWeight: '700' },
  presetPkg: { color: SlyroTokens.textMuted, fontSize: 11 },
  presetAction: { color: SlyroTokens.electricBlue, fontSize: 12, fontWeight: '800' },
});

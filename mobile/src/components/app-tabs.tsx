import { NativeTabs } from 'expo-router/native-tabs';

import { SlyroTokens } from '@/constants/theme';

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={SlyroTokens.bgSurface}
      indicatorColor={SlyroTokens.bgElevated}
      labelStyle={{
        default: { color: SlyroTokens.textMuted },
        selected: { color: SlyroTokens.electricBlue },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="world">
        <NativeTabs.Trigger.Label>World</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="globe.americas.fill" md="public" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="apps">
        <NativeTabs.Trigger.Label>Apps</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="apps" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="music">
        <NativeTabs.Trigger.Label>Music</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="music.note" md="music_note" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="customize">
        <NativeTabs.Trigger.Label>Customize</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="slider.horizontal.3" md="tune" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

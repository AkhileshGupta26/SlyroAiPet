import {
  TabList,
  TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MaxContentWidth, Radius, SlyroTokens, Spacing } from '@/constants/theme';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <SlyroWebTabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="world" href="/world" asChild>
            <TabButton>World</TabButton>
          </TabTrigger>
          <TabTrigger name="apps" href="/apps" asChild>
            <TabButton>Apps</TabButton>
          </TabTrigger>
          <TabTrigger name="music" href="/music" asChild>
            <TabButton>Music</TabButton>
          </TabTrigger>
          <TabTrigger name="customize" href="/customize" asChild>
            <TabButton>Customize</TabButton>
          </TabTrigger>
        </SlyroWebTabBar>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        styles.tabBtn,
        isFocused && styles.tabBtnFocused,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.tabText, isFocused && styles.tabTextFocused]}>
        {children}
      </Text>
    </Pressable>
  );
}

function SlyroWebTabBar(props: TabListProps) {
  return (
    <View {...props} style={styles.barWrap}>
      <View style={styles.barInner}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    width: '100%',
    backgroundColor: SlyroTokens.bgSurface,
    borderTopWidth: 1,
    borderTopColor: SlyroTokens.borderSubtle,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
  },
  barInner: {
    flexDirection: 'row',
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
    width: '100%',
    justifyContent: 'space-around',
  },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  tabBtnFocused: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.electricBlue,
    borderWidth: 1,
  },
  pressed: { opacity: 0.8 },
  tabText: { color: SlyroTokens.textMuted, fontSize: 13, fontWeight: '600' },
  tabTextFocused: { color: SlyroTokens.electricBlue, fontWeight: '800' },
});

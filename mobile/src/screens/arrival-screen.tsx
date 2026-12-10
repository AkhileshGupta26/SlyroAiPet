import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { Slyro3D } from '@/components/slyro-character';
import { Radius, SlyroTokens, Spacing } from '@/constants/theme';
import { useSlyro } from '@/context/slyro-context';
import type { CompanionProfile } from '@/types/slyro';

const APPEARANCES: Array<{
  id: CompanionProfile['appearance'];
  label: string;
  swatch: string;
}> = [
  { id: 'nebula_purple', label: 'Nebula Purple', swatch: '#5B21B6' },
  { id: 'electric_azure', label: 'Electric Azure', swatch: '#2563EB' },
  { id: 'starlight_violet', label: 'Starlight Violet', swatch: '#9333EA' },
];

export function ArrivalScreen() {
  const { completeArrival } = useSlyro();
  const [name, setName] = useState('Slyro');
  const [userName, setUserName] = useState('');
  const [appearance, setAppearance] =
    useState<CompanionProfile['appearance']>('nebula_purple');
  const [birthdayISO, setBirthdayISO] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEnterIsland = async () => {
    if (submitting) return;
    setSubmitting(true);
    const trimmedBday = birthdayISO.trim();
    const validBday = /^\d{4}-\d{2}-\d{2}$/.test(trimmedBday)
      ? trimmedBday
      : null;
    await completeArrival({
      name,
      userName: userName.trim() || 'Friend',
      appearance,
      birthdayISO: validBday,
    });
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.badge}>
            <Text style={styles.badgeText}>MAGICAL ARRIVAL</Text>
          </View>

          <Text style={styles.title}>Meet {name.trim() || 'Slyro'}</Text>
          <Text style={styles.subtitle}>
            A tiny living companion born on a floating sky island—ready to play,
            cast spells, jam to music, and help with your day.
          </Text>

          <View style={styles.previewCard}>
            <Slyro3D
              emotion="excited"
              appearance={appearance}
              wearables={{
                hat: 'wizard_hat',
                headphones: null,
                wand: 'starlight_wand',
                outfit: null,
              }}
              festival="none"
              activeSpell="starlight_spark"
              size={220}
            />
          </View>

          <View style={styles.formCard}>
            <Text style={styles.label}>Your Name (for Live Greeting)</Text>
            <TextInput
              value={userName}
              onChangeText={setUserName}
              placeholder="e.g. Aarav"
              placeholderTextColor={SlyroTokens.textMuted}
              maxLength={24}
              style={styles.input}
            />

            <Text style={styles.label}>Companion Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Slyro"
              placeholderTextColor={SlyroTokens.textMuted}
              maxLength={24}
              style={styles.input}
            />

            <Text style={styles.label}>Choose Magic Aura</Text>
            <View style={styles.appearanceRow}>
              {APPEARANCES.map((item) => {
                const selected = appearance === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setAppearance(item.id)}
                    style={[
                      styles.appearanceChip,
                      selected && styles.appearanceChipSelected,
                    ]}>
                    <View
                      style={[styles.swatch, { backgroundColor: item.swatch }]}
                    />
                    <Text style={styles.chipText}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>
              Your Birthday (optional, YYYY-MM-DD for Birthday Magic)
            </Text>
            <TextInput
              value={birthdayISO}
              onChangeText={setBirthdayISO}
              placeholder="2001-07-15"
              placeholderTextColor={SlyroTokens.textMuted}
              maxLength={10}
              style={styles.input}
            />
          </View>

          <Pressable
            onPress={handleEnterIsland}
            disabled={submitting}
            style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaPressed,
            ]}>
            <Text style={styles.ctaText}>
              {submitting ? 'Summoning Island...' : 'Enter Floating Island'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: SlyroTokens.bgDeep,
  },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
    alignItems: 'center',
  },
  badge: {
    backgroundColor: SlyroTokens.bgElevated,
    borderColor: SlyroTokens.electricBlue,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  badgeText: {
    color: SlyroTokens.electricBlue,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: SlyroTokens.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: SlyroTokens.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 360,
  },
  previewCard: {
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: SlyroTokens.bgSurface,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  label: {
    color: SlyroTokens.softLavender,
    fontSize: 13,
    fontWeight: '600',
    marginTop: Spacing.one,
  },
  input: {
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: SlyroTokens.textPrimary,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: 15,
  },
  appearanceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  appearanceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: SlyroTokens.bgDeep,
    borderColor: SlyroTokens.borderSubtle,
    borderWidth: 1,
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
  },
  appearanceChipSelected: {
    borderColor: SlyroTokens.electricBlue,
    backgroundColor: SlyroTokens.bgElevated,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  chipText: {
    color: SlyroTokens.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  ctaButton: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: SlyroTokens.electricBlue,
    borderRadius: Radius.pill,
    paddingVertical: 15,
    alignItems: 'center',
  },
  ctaPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  ctaText: {
    color: '#061224',
    fontSize: 16,
    fontWeight: '800',
  },
});

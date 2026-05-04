import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Platform, ScrollView, StatusBar, Switch,
  Alert, TextInput, PanResponder, Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../context/AuthContext';
import { useAppTheme, THEMES, ThemeType } from '../context/ThemeContext';
// @ts-ignore
import * as ImagePicker from 'expo-image-picker';
import {
  scheduleReadingReminder,
  cancelReminder,
  getScheduledReminder,
  registerForPushNotificationsAsync
} from '../hooks/useNotifications';

const { width: SCREEN_W } = Dimensions.get('window');
const PICKER_WIDTH = SCREEN_W - 80;
const PICKER_HEIGHT = 180;

// ── HSL helpers ──────────────────────────────────────────────────────────────
function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToHSL(hex: string): { h: number; s: number; l: number } {
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16); g = parseInt(hex[2] + hex[2], 16); b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16); g = parseInt(hex.slice(3, 5), 16); b = parseInt(hex.slice(5, 7), 16);
  }
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

// ── Gradient Color Picker Component ──────────────────────────────────────────
function GradientColorPicker({ value, onChange, label, config }: {
  value: string; onChange: (hex: string) => void; label: string; config: any;
}) {
  const hsl = hexToHSL(value);
  const [hue, setHue] = useState(hsl.h);
  const [sat, setSat] = useState(hsl.s);
  const [light, setLight] = useState(hsl.l);
  const [hexInput, setHexInput] = useState(value);

  useEffect(() => {
    const newHsl = hexToHSL(value);
    setHue(newHsl.h);
    setSat(newHsl.s);
    setLight(newHsl.l);
    setHexInput(value);
  }, [value]);

  const updateFromHSL = useCallback((h: number, s: number, l: number) => {
    const hex = hslToHex(h, s, l);
    setHexInput(hex);
    onChange(hex);
  }, [onChange]);

  // Hue bar pan responder
  const huePan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const x = Math.max(0, Math.min(e.nativeEvent.locationX, PICKER_WIDTH));
      const newHue = Math.round((x / PICKER_WIDTH) * 360);
      setHue(newHue);
      updateFromHSL(newHue, sat, light);
    },
    onPanResponderMove: (e) => {
      const x = Math.max(0, Math.min(e.nativeEvent.locationX, PICKER_WIDTH));
      const newHue = Math.round((x / PICKER_WIDTH) * 360);
      setHue(newHue);
      updateFromHSL(newHue, sat, light);
    },
  });

  // Saturation bar
  const satPan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const x = Math.max(0, Math.min(e.nativeEvent.locationX, PICKER_WIDTH));
      const newSat = Math.round((x / PICKER_WIDTH) * 100);
      setSat(newSat);
      updateFromHSL(hue, newSat, light);
    },
    onPanResponderMove: (e) => {
      const x = Math.max(0, Math.min(e.nativeEvent.locationX, PICKER_WIDTH));
      const newSat = Math.round((x / PICKER_WIDTH) * 100);
      setSat(newSat);
      updateFromHSL(hue, newSat, light);
    },
  });

  // Lightness bar
  const lightPan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const x = Math.max(0, Math.min(e.nativeEvent.locationX, PICKER_WIDTH));
      const newLight = Math.round((x / PICKER_WIDTH) * 100);
      setLight(newLight);
      updateFromHSL(hue, sat, newLight);
    },
    onPanResponderMove: (e) => {
      const x = Math.max(0, Math.min(e.nativeEvent.locationX, PICKER_WIDTH));
      const newLight = Math.round((x / PICKER_WIDTH) * 100);
      setLight(newLight);
      updateFromHSL(hue, sat, newLight);
    },
  });

  const handleHexChange = (text: string) => {
    setHexInput(text);
    if (/^#[0-9A-Fa-f]{6}$/.test(text)) {
      const newHsl = hexToHSL(text);
      setHue(newHsl.h);
      setSat(newHsl.s);
      setLight(newHsl.l);
      onChange(text);
    }
  };

  // Generate gradient colors for hue bar
  const hueColors = Array.from({ length: 13 }, (_, i) => hslToHex(i * 30, 100, 50));
  // Saturation gradient
  const satStart = hslToHex(hue, 0, light);
  const satEnd = hslToHex(hue, 100, light);
  // Light gradient
  const lightMid = hslToHex(hue, sat, 50);

  return (
    <Animated.View entering={FadeInDown.duration(400)} style={pStyles.pickerWrapper}>
      <Text style={[pStyles.pickerLabel, { color: config.onSurfaceVariant }]}>{label}</Text>

      {/* Preview Swatch */}
      <View style={pStyles.previewRow}>
        <View style={[pStyles.previewSwatch, { backgroundColor: value }]}>
          <View style={pStyles.previewShine} />
        </View>
        <View style={pStyles.previewInfo}>
          <Text style={[pStyles.previewHex, { color: config.onSurface }]}>{value.toUpperCase()}</Text>
          <Text style={[pStyles.previewHSL, { color: config.onSurfaceVariant }]}>
            H:{hue}° S:{sat}% L:{light}%
          </Text>
        </View>
      </View>

      {/* Hue Slider */}
      <View style={pStyles.sliderSection}>
        <Text style={[pStyles.sliderLabel, { color: config.onSurfaceVariant }]}>Tono</Text>
        <View
          {...huePan.panHandlers}
          style={[pStyles.gradientBar, {
            background: Platform.OS === 'web'
              ? `linear-gradient(to right, ${hueColors.join(', ')})`
              : undefined,
            backgroundColor: Platform.OS !== 'web' ? `hsl(${hue}, 100%, 50%)` : undefined,
          } as any]}
        >
          <View style={[pStyles.sliderThumb, {
            left: Math.min((hue / 360) * PICKER_WIDTH - 12, PICKER_WIDTH - 24),
            backgroundColor: hslToHex(hue, 100, 50),
          }]} />
        </View>
      </View>

      {/* Saturation Slider */}
      <View style={pStyles.sliderSection}>
        <Text style={[pStyles.sliderLabel, { color: config.onSurfaceVariant }]}>Saturación</Text>
        <View
          {...satPan.panHandlers}
          style={[pStyles.gradientBar, {
            background: Platform.OS === 'web'
              ? `linear-gradient(to right, ${satStart}, ${satEnd})`
              : undefined,
            backgroundColor: Platform.OS !== 'web' ? satEnd : undefined,
          } as any]}
        >
          <View style={[pStyles.sliderThumb, {
            left: Math.min((sat / 100) * PICKER_WIDTH - 12, PICKER_WIDTH - 24),
            backgroundColor: hslToHex(hue, sat, light),
          }]} />
        </View>
      </View>

      {/* Lightness Slider */}
      <View style={pStyles.sliderSection}>
        <Text style={[pStyles.sliderLabel, { color: config.onSurfaceVariant }]}>Luminosidad</Text>
        <View
          {...lightPan.panHandlers}
          style={[pStyles.gradientBar, {
            background: Platform.OS === 'web'
              ? `linear-gradient(to right, #000000, ${lightMid}, #ffffff)`
              : undefined,
            backgroundColor: Platform.OS !== 'web' ? lightMid : undefined,
          } as any]}
        >
          <View style={[pStyles.sliderThumb, {
            left: Math.min((light / 100) * PICKER_WIDTH - 12, PICKER_WIDTH - 24),
            backgroundColor: hslToHex(hue, sat, light),
          }]} />
        </View>
      </View>

      {/* Hex Input */}
      <View style={[pStyles.hexRow, { backgroundColor: config.surfaceContainer }]}>
        <Text style={[pStyles.hexLabel, { color: config.onSurfaceVariant }]}>HEX</Text>
        <TextInput
          style={[pStyles.hexInput, { color: config.onSurface, borderColor: config.outlineVariant }]}
          value={hexInput}
          onChangeText={handleHexChange}
          maxLength={7}
          placeholder="#FFFFFF"
          placeholderTextColor={config.onSurfaceVariant + '60'}
          autoCapitalize="characters"
        />
      </View>
    </Animated.View>
  );
}

// ── Setting Row Component ────────────────────────────────────────────────────
function SettingRow({ icon, label, sublabel, right, onPress, config }: any) {
  return (
    <TouchableOpacity
      style={[styles.settingRow, { backgroundColor: config.surfaceContainer }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIcon, { backgroundColor: config.primary + '1A' }]}>
        <Ionicons name={icon as any} size={18} color={config.primary} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingLabel, { color: config.onSurface }]}>{label}</Text>
        {sublabel && <Text style={[styles.settingSubLabel, { color: config.onSurfaceVariant }]}>{sublabel}</Text>}
      </View>
      {right ?? (onPress && <Ionicons name="chevron-forward" size={16} color={config.outlineVariant} />)}
    </TouchableOpacity>
  );
}

// ── Main Screen ──────────────────────────────────────────────────────────────
export default function PersonalizacionScreen() {
  const { user, logout } = useAuth();
  const {
    theme, setTheme, config, customBg, setCustomBg,
    bgBlur, setBgBlur, bgOpacity, setBgOpacity,
    customColor, setCustomColor, customSurface, setCustomSurface
  } = useAppTheme();
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState({ hour: 20, minute: 0 });
  const [hh, setHh] = useState('20');
  const [mm, setMm] = useState('00');

  useEffect(() => {
    async function init() {
      const data = await getScheduledReminder();
      setRemindersEnabled(data.active);
      setReminderTime({ hour: data.hour, minute: data.minute });
      setHh(data.hour.toString().padStart(2, '0'));
      setMm(data.minute.toString().padStart(2, '0'));
    }
    init();
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setCustomBg(result.assets[0].uri);
      setTheme('custom');
    }
  };

  const toggleReminders = async (val: boolean) => {
    if (val) {
      const granted = await registerForPushNotificationsAsync();
      if (!granted) {
        Alert.alert('Permisos necesarios', 'Por favor habilita las notificaciones en los ajustes de tu teléfono.');
        return;
      }
      await scheduleReadingReminder(reminderTime.hour, reminderTime.minute);
      setRemindersEnabled(true);
    } else {
      await cancelReminder();
      setRemindersEnabled(false);
    }
  };
  const updateReminderTime = async (h: string, m: string) => {
    let hour = parseInt(h);
    let minute = parseInt(m);
    
    if (isNaN(hour) || hour < 0 || hour > 23) hour = 20;
    if (isNaN(minute) || minute < 0 || minute > 59) minute = 0;

    setReminderTime({ hour, minute });
    if (remindersEnabled) {
      await scheduleReadingReminder(hour, minute);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: config.surface }]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={[styles.title, { color: config.onSurface }]}>Personalización</Text>
        <Text style={[styles.headerSub, { color: config.onSurfaceVariant }]}>Haz tuya la experiencia</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {user && (
          <Animated.View entering={FadeInUp.delay(100).duration(500)} style={[styles.profileCard, { backgroundColor: config.surfaceContainer, borderColor: config.outlineVariant + '20' }]}>
            <View style={[styles.avatar, { backgroundColor: config.primary + '20' }]}>
              <Text style={[styles.avatarText, { color: config.primary }]}>{user.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: config.onSurface }]}>{user.name}</Text>
              <Text style={[styles.profileEmail, { color: config.onSurfaceVariant }]}>{user.email}</Text>
            </View>
            <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
              <Ionicons name="log-out-outline" size={18} color="#ff6e84" />
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Theme Selector */}
        <Text style={[styles.sectionTitle, { color: config.onSurfaceVariant + '80' }]}>ESTILO VISUAL</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.themeScroll}>
          {(Object.keys(THEMES) as ThemeType[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                styles.themeBubble,
                { backgroundColor: THEMES[t].surface, borderColor: theme === t ? config.primary : config.outlineVariant + '30' }
              ]}
              onPress={() => setTheme(t)}
            >
              <View style={[styles.themePrimary, { backgroundColor: t === 'custom' ? customColor : THEMES[t].primary }]} />
              <Text style={[styles.themeLabel, { color: THEMES[t].onSurface }]}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Color Pickers - visible when custom theme selected */}
        {theme === 'custom' && (
          <View>
            <GradientColorPicker
              value={customColor}
              onChange={setCustomColor}
              label="COLOR DE ESENCIA (ACENTO)"
              config={config}
            />
            <GradientColorPicker
              value={customSurface}
              onChange={setCustomSurface}
              label="COLOR DE FONDO GENERAL"
              config={config}
            />
          </View>
        )}

        {/* Background Settings */}
        <Text style={[styles.sectionTitle, { color: config.onSurfaceVariant + '80' }]}>FONDO PERSONALIZADO</Text>
        <View style={[styles.group, { backgroundColor: config.surfaceContainer, borderColor: config.outlineVariant + '20' }]}>
          <SettingRow
            icon="image-outline" label="Subir Fondo" sublabel={customBg ? "Imagen activa" : "Usa tu propia foto"}
            onPress={pickImage} config={config}
          />
          {customBg && (
            <>
              <SettingRow
                icon="flask-outline" label="Efecto Desenfoque (Blur)" sublabel={`${bgBlur}%`}
                onPress={() => setBgBlur(bgBlur >= 50 ? 0 : bgBlur + 10)} config={config}
              />
              <SettingRow
                icon="moon-outline" label="Opacidad de Capa" sublabel={`${Math.round(bgOpacity * 100)}%`}
                onPress={() => setBgOpacity(bgOpacity >= 0.8 ? 0.2 : bgOpacity + 0.2)} config={config}
              />
              <SettingRow icon="trash-outline" label="Quitar Fondo" onPress={() => setCustomBg(null)} config={config} />
            </>
          )}
        </View>

        {/* Reminders with Digital Picker */}
        <Text style={[styles.sectionTitle, { color: config.onSurfaceVariant + '80' }]}>RECORDATORIOS</Text>
        <View style={[styles.group, { backgroundColor: config.surfaceContainer, borderColor: config.outlineVariant + '20' }]}>
          <SettingRow
            icon="notifications-outline" label="Notificación Diaria" sublabel="Recordario para leer"
            right={<Switch value={remindersEnabled} onValueChange={toggleReminders} trackColor={{ true: config.primary }} />}
            config={config}
          />
          <View style={styles.timePickerContainer}>
            <View style={[styles.settingIcon, { backgroundColor: config.primary + '1A' }]}>
              <Ionicons name="time-outline" size={18} color={config.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: config.onSurface }]}>Hora de Lectura</Text>
              <Text style={[styles.settingSubLabel, { color: config.onSurfaceVariant }]}>Define tu momento ideal</Text>
            </View>
            <View style={styles.digitalPicker}>
              <TextInput
                style={[styles.timeInput, { backgroundColor: config.surface, color: config.primary, borderColor: config.outlineVariant }]}
                value={hh}
                onChangeText={(t) => {
                  const val = t.replace(/[^0-9]/g, '');
                  if (parseInt(val) <= 23 || val === '') setHh(val);
                }}
                onBlur={() => {
                  const val = hh.padStart(2, '0');
                  setHh(val);
                  updateReminderTime(val, mm);
                }}
                keyboardType="number-pad"
                maxLength={2}
              />
              <Text style={{ color: config.onSurfaceVariant, fontWeight: '800' }}>:</Text>
              <TextInput
                style={[styles.timeInput, { backgroundColor: config.surface, color: config.primary, borderColor: config.outlineVariant }]}
                value={mm}
                onChangeText={(t) => {
                  const val = t.replace(/[^0-9]/g, '');
                  if (parseInt(val) <= 59 || val === '') setMm(val);
                }}
                onBlur={() => {
                  const val = mm.padStart(2, '0');
                  setMm(val);
                  updateReminderTime(hh, val);
                }}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ── Picker styles ────────────────────────────────────────────────────────────
const pStyles = StyleSheet.create({
  pickerWrapper: { marginBottom: 20, paddingHorizontal: 4 },
  pickerLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginTop: 20, marginBottom: 15 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 20 },
  previewSwatch: { width: 60, height: 60, borderRadius: 20, overflow: 'hidden' },
  previewShine: { width: '50%', height: '50%', backgroundColor: 'rgba(255,255,255,0.15)', borderBottomRightRadius: 30 },
  previewInfo: { gap: 4 },
  previewHex: { fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  previewHSL: { fontSize: 12, fontWeight: '600' },
  sliderSection: { marginBottom: 16 },
  sliderLabel: { fontSize: 11, fontWeight: '700', marginBottom: 8, letterSpacing: 0.5 },
  gradientBar: { width: PICKER_WIDTH, height: 32, borderRadius: 16, position: 'relative', justifyContent: 'center' },
  sliderThumb: {
    position: 'absolute', width: 24, height: 24, borderRadius: 12,
    borderWidth: 3, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 6,
  },
  hexRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, marginTop: 8 },
  hexLabel: { fontSize: 13, fontWeight: '800' },
  hexInput: { flex: 1, fontSize: 16, fontWeight: '700', letterSpacing: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
});

// ── Main styles ──────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60 },
  header: { paddingHorizontal: 25, marginBottom: 20 },
  title: { fontSize: 32, fontWeight: '800' },
  headerSub: { fontSize: 14, marginTop: 4, opacity: 0.7 },
  scroll: { paddingHorizontal: 20, paddingBottom: 120 },
  profileCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, padding: 16, gap: 14, borderWidth: 1, marginBottom: 20 },
  avatar: { width: 50, height: 50, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 20, fontWeight: '800' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 16, fontWeight: '700' },
  profileEmail: { fontSize: 12, marginTop: 2 },
  logoutBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,110,132,0.1)', justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginTop: 20, marginBottom: 10, paddingHorizontal: 4 },
  themeScroll: { gap: 12, paddingBottom: 5 },
  themeBubble: { width: 100, padding: 12, borderRadius: 20, borderWidth: 2, alignItems: 'center', gap: 8 },
  themePrimary: { width: 30, height: 30, borderRadius: 15 },
  themeLabel: { fontSize: 11, fontWeight: '700' },
  group: { borderRadius: 24, overflow: 'hidden', borderWidth: 1, marginTop: 5 },
  settingRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  settingIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  settingText: { flex: 1 },
  settingLabel: { fontSize: 15, fontWeight: '600' },
  settingSubLabel: { fontSize: 12, marginTop: 2 },
  stitchBadge: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 24, padding: 20, marginTop: 30, borderWidth: 1 },
  stitchTitle: { fontSize: 14, fontWeight: '700' },
  stitchSub: { fontSize: 12, marginTop: 2 },
  timePickerContainer: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  digitalPicker: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeInput: { width: 44, height: 40, borderRadius: 12, borderWidth: 1, textAlign: 'center', fontSize: 16, fontWeight: '800' },
});

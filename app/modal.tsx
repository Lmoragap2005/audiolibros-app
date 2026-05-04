import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from './context/AuthContext';
import { useAppTheme, THEMES, ThemeType } from './context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';

export default function ModalScreen() {
  const { user, logout } = useAuth();
  const {
    theme, config, customColor, bgBlur, bgOpacity, customBg,
    setTheme, setCustomBg, setCustomColor, setBgBlur, setBgOpacity
  } = useAppTheme();

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro de que deseas salir?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar Sesión', style: 'destructive', onPress: () => {
          logout();
          router.replace('/login');
        }
      }
    ]);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setCustomBg(result.assets[0].uri);
    }
  };

  const COLORS = ['#aba3ff', '#ff94c8', '#f87171', '#10b981', '#3b82f6', '#a855f7', '#eab308', '#f97316'];

  return (
    <View style={[styles.container, { backgroundColor: config.surface }]}>
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Profile Header */}
        <View style={styles.profileSection}>
          <View style={[styles.avatar, { backgroundColor: config.primary + '20' }]}>
            <Text style={[styles.avatarText, { color: config.primary }]}>
              {user?.name?.charAt(0).toUpperCase() || 'L'}
            </Text>
          </View>
          <Text style={[styles.userName, { color: config.onSurface }]}>{user?.name || 'Lector Adventurero'}</Text>
          <Text style={[styles.userEmail, { color: config.onSurfaceVariant }]}>{user?.email || 'usuario@ejemplo.com'}</Text>
        </View>

        {/* Theme Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: config.onSurfaceVariant }]}>INTERFAZ Y ESENCIAS</Text>

          <View style={styles.themeGrid}>
            {(Object.keys(THEMES) as ThemeType[]).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.themeItem,
                  { backgroundColor: THEMES[t].surfaceContainer },
                  theme === t && { borderColor: config.primary, borderWidth: 2 }
                ]}
                onPress={() => setTheme(t)}
              >
                <View style={[styles.themePreview, { backgroundColor: THEMES[t].primary }]} />
                <Text style={[styles.themeLabel, { color: THEMES[t].onSurface }]}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Custom Color Picker (Essences) */}
        {theme === 'custom' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: config.onSurfaceVariant }]}>COLOR DE LA ESENCIA</Text>
            <View style={styles.colorGrid}>
              {COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: c },
                    customColor === c && { borderColor: '#fff', borderWidth: 3 }
                  ]}
                  onPress={() => setCustomColor(c)}
                />
              ))}
            </View>
          </View>
        )}

        {/* Background Customization */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: config.onSurfaceVariant }]}>FONDO PERSONALIZADO (LECTURA)</Text>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: config.surfaceContainer }]}
            onPress={pickImage}
          >
            <Ionicons name="image-outline" size={22} color={config.primary} />
            <Text style={[styles.actionBtnText, { color: config.onSurface }]}>Cambiar Imagen de Fondo</Text>
            {customBg && <Ionicons name="checkmark-circle" size={20} color={config.primary} />}
          </TouchableOpacity>

          {customBg && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: config.surfaceContainer, marginTop: 10 }]}
              onPress={() => setCustomBg(null)}
            >
              <Ionicons name="trash-outline" size={22} color="#f87171" />
              <Text style={[styles.actionBtnText, { color: '#f87171' }]}>Eliminar Fondo</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.logoutBtn, { borderColor: config.outlineVariant }]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={20} color="#f87171" />
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Close Button */}
      <TouchableOpacity
        style={[styles.closeBtn, { backgroundColor: config.surfaceHigh }]}
        onPress={() => router.back()}
      >
        <Ionicons name="close" size={24} color={config.onSurface} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 25 },
  profileSection: { alignItems: 'center', marginVertical: 40 },
  avatar: { width: 80, height: 80, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  avatarText: { fontSize: 32, fontWeight: '800' },
  userName: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  userEmail: { fontSize: 14, opacity: 0.7 },
  section: { marginBottom: 35 },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 15, opacity: 0.8 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  themeItem: { width: '47%', padding: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: 'transparent' },
  themePreview: { width: 24, height: 24, borderRadius: 8 },
  themeLabel: { fontSize: 14, fontWeight: '600' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15 },
  colorCircle: { width: 44, height: 44, borderRadius: 22 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', padding: 18, borderRadius: 20, gap: 15 },
  actionBtnText: { flex: 1, fontSize: 16, fontWeight: '600' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: 20, borderWidth: 1, gap: 10, marginTop: 10 },
  logoutText: { color: '#f87171', fontSize: 16, fontWeight: '700' },
  closeBtn: { position: 'absolute', top: 20, right: 20, width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 5 },
});

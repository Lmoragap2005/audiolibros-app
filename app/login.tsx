import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Platform, StatusBar,
  KeyboardAvoidingView, ScrollView, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './context/AuthContext';
import { useAppTheme } from './context/ThemeContext';
import Animated, { FadeInUp, FadeInDown, Layout } from 'react-native-reanimated';

export default function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const { login, signUp } = useAuth();
  const { config } = useAppTheme();

  const showMsg = (title: string, msg: string) => {
    if (Platform.OS === 'web') {
      window.alert(title + '\n\n' + msg);
    } else {
      Alert.alert(title, msg);
    }
  };

  const handleAuth = async () => {
    if (!email || !password || (mode === 'signup' && !nombre)) {
      showMsg('Faltan datos', 'Por favor llena todos los campos.');
      return;
    }

    setCargando(true);
    try {
      if (mode === 'signup') {
        await signUp(email, password, nombre);
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      showMsg('Error de autenticación', err.message || 'Ocurrió un error. Intenta de nuevo.');
    } finally {
      setCargando(false);
    }
  };


  return (
    <View style={[styles.container, { backgroundColor: config.surface }]}>
      <StatusBar barStyle="light-content" />
      
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View entering={FadeInUp.duration(600)} style={styles.content}>
            <View style={[styles.iconBubble, { backgroundColor: config.surfaceContainer }]}>
              <Ionicons name="headset-outline" size={50} color={config.primary} />
            </View>
            
            <Text style={[styles.title, { color: config.onSurface }]}>
              {mode === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
            </Text>
            <Text style={[styles.subtitle, { color: config.onSurfaceVariant }]}>
              {mode === 'login' 
                ? 'Ingresa tus credenciales para continuar con tus audiolibros.' 
                : 'Únete a la mejor experiencia de lectura con inteligencia artificial.'}
            </Text>

            <View style={styles.form}>
              {mode === 'signup' && (
                <Animated.View entering={FadeInDown} layout={Layout}>
                  <View style={[styles.inputContainer, { backgroundColor: config.surfaceContainer }]}>
                    <Ionicons name="person-outline" size={20} color={config.onSurfaceVariant} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { color: config.onSurface }]}
                      placeholder="Nombre completo"
                      placeholderTextColor={config.onSurfaceVariant + '80'}
                      value={nombre}
                      onChangeText={setNombre}
                    />
                  </View>
                </Animated.View>
              )}

              <View style={[styles.inputContainer, { backgroundColor: config.surfaceContainer }]}>
                <Ionicons name="mail-outline" size={20} color={config.onSurfaceVariant} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: config.onSurface }]}
                  placeholder="Correo electrónico"
                  placeholderTextColor={config.onSurfaceVariant + '80'}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: config.surfaceContainer }]}>
                <Ionicons name="lock-closed-outline" size={20} color={config.onSurfaceVariant} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: config.onSurface }]}
                  placeholder="Contraseña"
                  placeholderTextColor={config.onSurfaceVariant + '80'}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  { backgroundColor: config.primary },
                  cargando && { opacity: 0.7 }
                ]}
                onPress={handleAuth}
                disabled={cargando}
              >
                {cargando ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={[styles.submitBtnText, { color: '#000' }]}>
                    {mode === 'login' ? 'Iniciar Sesión' : 'Registrarse'}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.switchMode}
                onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}
              >
                <Text style={[styles.switchText, { color: config.onSurfaceVariant }]}>
                  {mode === 'login' ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
                  <Text style={{ color: config.primary, fontWeight: '700' }}>
                    {mode === 'login' ? 'Regístrate aquí' : 'Ingresa aquí'}
                  </Text>
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 30 },
  content: { alignItems: 'center' },
  iconBubble: { width: 90, height: 90, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 25 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 35, paddingHorizontal: 20 },
  form: { width: '100%', gap: 15 },
  inputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderRadius: 16, 
    paddingHorizontal: 15, 
    width: '100%',
    marginBottom: 5
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 16, fontSize: 16, fontWeight: '600' },
  submitBtn: { width: '100%', paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  submitBtnText: { fontSize: 17, fontWeight: '800' },
  switchMode: { marginTop: 20, padding: 10 },
  switchText: { fontSize: 14, textAlign: 'center' },
});

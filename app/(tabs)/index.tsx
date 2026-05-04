import React, { useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  FlatList,
  View,
  Text,
  StatusBar,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { useBooks, Libro } from '../hooks/useBooks';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import * as FileSystem from 'expo-file-system';
import BookDetailSheet from '../components/BookDetailSheet';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48 - 12) / 2;

const COVER_GRADIENTS = [
  ['#aba3ff', '#6e60e8'],
  ['#ff94c8', '#ff3894'],
  ['#fecaca', '#f87171'],
  ['#a7f3d0', '#10b981'],
  ['#bfdbfe', '#3b82f6'],
  ['#e9d5ff', '#a855f7'],
  ['#fde047', '#eab308'],
  ['#fed7aa', '#f97316']
];

interface BookCardProps {
  libro: Libro;
  index: number;
  config: any;
  onPress: (libro: Libro) => void;
  onDelete: (id: string) => void;
}

function BookCoverCard({ libro, index, config, onPress, onDelete }: BookCardProps) {
  const progreso = libro.paginas && libro.paginaActual
    ? Math.round((libro.paginaActual / libro.paginas) * 100) : 0;

  const colorIndex = libro.coverColorIndex ?? (index % COVER_GRADIENTS.length);
  const gradient = COVER_GRADIENTS[colorIndex];

  const confirmDelete = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('¿Seguro que deseas eliminar "' + libro.nombre + '"?')) {
        onDelete(libro.id);
      }
    } else {
      Alert.alert('Eliminar audiolibro', '¿Seguro que deseas eliminar "' + libro.nombre + '"?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(libro.id) }
      ]);
    }
  };

  return (
    <Animated.View
      entering={FadeInUp.delay(index * 100).springify().damping(15)}
      layout={Layout.springify().damping(15)}
      style={styles.cardContainer}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => onPress(libro)}
        onLongPress={confirmDelete}
        style={styles.cardInner}
      >
        <View style={styles.coverShadow}>
          <LinearGradient
            colors={gradient as any}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cover}
          >
            <View style={styles.coverOverlay}>
              <Ionicons name="book" size={40} color="rgba(255,255,255,0.2)" />
              <Text style={styles.coverText} numberOfLines={4}>
                {libro.nombre.replace('.pdf', '')}
              </Text>
              <View style={styles.spineEffect} />
            </View>
          </LinearGradient>

          {/* Badge de Progreso Flotante (si es mayor a 0) */}
          {progreso > 0 && (
            <View style={[styles.progressBadge, { backgroundColor: config.surfaceContainer + 'E0' }]}>
              <Text style={[styles.progressBadgeText, { color: config.primary }]}>{progreso}%</Text>
            </View>
          )}
        </View>

        {/* Card details */}
        <View style={styles.cardDetails}>
          <Text style={[styles.cardTitle, { color: config.onSurface }]} numberOfLines={2}>
            {libro.nombre.replace('.pdf', '')}
          </Text>

          {/* Progress bar - always visible */}
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBarTrack, { backgroundColor: config.outlineVariant + '25' }]}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.max(progreso, 2)}%`,
                    backgroundColor: config.primary,
                  }
                ]}
              />
            </View>
            <Text style={[styles.progressBarLabel, { color: config.onSurfaceVariant }]}>
              {progreso}%
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function LibreriaScreen() {
  const { user } = useAuth();
  const { config } = useAppTheme();
  const { libros, loading, agregarLibro, eliminarLibro } = useBooks();
  const [importing, setImporting] = useState(false);
  const [selectedLibro, setSelectedLibro] = useState<Libro | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);

  const hora = new Date().getHours();
  const getSaludo = () => {
    if (hora < 12) return 'Buenos días';
    if (hora < 19) return 'Buenas tardes';
    return 'Buenas noches';
  };
  const saludo = getSaludo();
  const firstName = user?.name ? user.name.split(' ')[0] : 'Lector';

  const onImportBook = async () => {
    setImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.length) {
        const asset = result.assets[0];
        let finalUri = asset.uri;

        // En web: cachear los bytes del PDF para que el lector pueda acceder después
        if (Platform.OS === 'web') {
          try {
            const { cachePdfData } = require('../utils/pdfCache');
            const resp = await fetch(asset.uri);
            const ab = await resp.arrayBuffer();
            cachePdfData(finalUri, ab);
          } catch (cacheErr) {
            console.warn('No se pudo cachear el PDF', cacheErr);
          }
        } else {
          try {
            const newPath = (FileSystem as any).documentDirectory + 'pdf_' + Math.random().toString(36).substring(7) + '.pdf';
            await (FileSystem as any).copyAsync({ from: asset.uri, to: newPath });
            finalUri = newPath;
          } catch (fsError) {
            console.warn('Could not copy to local filesystem, using cache uri', fsError);
          }
        }

        try {
          await agregarLibro(asset.name, finalUri, undefined);
          if (Platform.OS === 'web') window.alert('¡Libro agregado correctamente!');
          else Alert.alert('¡Éxito!', 'Libro agregado correctamente a tu librería.');
        } catch (err: any) {
          const msg = err.message || 'No se pudo guardar el libro.';
          if (Platform.OS === 'web') window.alert('Error: ' + msg);
          else Alert.alert('Error al guardar', msg);
        }
      }
    } catch (e: any) {
      const msg = e.message || 'Hubo un problema al abrir el archivo.';
      if (Platform.OS === 'web') window.alert('Error: ' + msg);
      else Alert.alert('Error', msg);
    } finally {
      setImporting(false);
    }
  };

  const handleBookPress = (libro: Libro) => {
    setSelectedLibro(libro);
    setSheetVisible(true);
  };

  const handleStartReading = (mode: 'narrar' | 'leer') => {
    setSheetVisible(false);
    if (!selectedLibro) return;
    
    router.push({
      pathname: '/lector',
      params: { 
        id: selectedLibro.id, 
        uri: selectedLibro.uri, 
        nombre: selectedLibro.nombre,
        mode 
      }
    });
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: config.surface }]}>
        <ActivityIndicator size="large" color={config.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: config.surface }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.saludo, { color: config.onSurfaceVariant }]}>{saludo} 👋</Text>
          <Text style={[styles.headerTitle, { color: config.onSurface }]}>
            Librería de <Text style={{ color: config.primary }}>{firstName}</Text>
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.profileBtn, { backgroundColor: config.surfaceContainer }]}
          onPress={() => user ? router.push('/modal') : router.push('/login')}
        >
          {user ? (
            <Text style={[styles.profileInitial, { color: config.primary }]}>{user.name.charAt(0).toUpperCase()}</Text>
          ) : (
            <Ionicons name="person-outline" size={20} color={config.primary} />
          )}
        </TouchableOpacity>
      </View>

      {/* Content - Grilla 2 Columnas */}
      {libros.length > 0 ? (
        <FlatList
          key="lib-grid"
          data={[...libros, { isAddBtn: true, id: 'add_button' }]}
          numColumns={2}
          keyExtractor={(item: any) => item.id}
          renderItem={({ item, index }: any) => {
            if (item.isAddBtn) {
              return (
                <Animated.View entering={FadeInUp.delay(index * 100).springify().damping(15)} style={[styles.cardContainer, { justifyContent: 'flex-start' }]}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={onImportBook}
                    disabled={importing}
                    style={[styles.cover, { backgroundColor: config.surfaceContainer, borderWidth: 2, borderColor: config.outlineVariant + '40', borderStyle: 'dashed' }]}
                  >
                    {importing ? (
                      <ActivityIndicator size="large" color={config.primary} />
                    ) : (
                      <>
                        <Ionicons name="add-circle-outline" size={40} color={config.primary} style={{ marginBottom: 10 }} />
                        <Text style={{ color: config.onSurfaceVariant, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>
                          Importar Nuevo PDF
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            }
            return <BookCoverCard libro={item} index={index} config={config} onPress={handleBookPress} onDelete={eliminarLibro} />;
          }}
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.empty}>
          <View style={[styles.emptyBubble, { backgroundColor: config.surfaceContainer }]}>
            <View style={[styles.emptyInner, { backgroundColor: config.primary + '1F' }]}>
              <Ionicons name="headset" size={48} color={config.primary} />
            </View>
          </View>
          <Text style={[styles.emptyTitle, { color: config.onSurface }]}>Tu librería está vacía</Text>
          <Text style={[styles.emptyText, { color: config.onSurfaceVariant }]}>
            Importa un PDF y conviértelo{'\n'}en un audiolibro con IA
          </Text>
          <TouchableOpacity
            style={[styles.importBtn, { backgroundColor: config.primary }]}
            activeOpacity={0.85}
            onPress={onImportBook}
            disabled={importing}
          >
            {importing ? <ActivityIndicator size="small" color="#000" /> : <Ionicons name="cloud-upload-outline" size={18} color="#000" />}
            <Text style={styles.importBtnText}>{importing ? 'Importando...' : 'Importar mi primer libro'}</Text>
          </TouchableOpacity>
        </View>
      )}

      <BookDetailSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        libro={selectedLibro}
        onAction={handleStartReading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 50 },
  center: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 24,
    marginBottom: 25,
    marginTop: Platform.OS === 'ios' ? 20 : 10
  },
  headerLeft: { flex: 1, gap: 2 },
  saludo: { fontSize: 13, fontWeight: '600', opacity: 0.6, letterSpacing: 0.5, textTransform: 'uppercase' },
  headerTitle: { fontSize: 32, fontWeight: '900', letterSpacing: -1.2 },
  profileBtn: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginLeft: 12 },
  profileInitial: { fontSize: 18, fontWeight: '800' },
  list: { paddingHorizontal: 24, paddingBottom: 130, gap: 20 },
  columnWrapper: { gap: 15 },
  cardContainer: { width: CARD_WIDTH, marginBottom: 0 },
  cardInner: { gap: 10 },
  coverShadow: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    position: 'relative'
  },
  cover: { height: CARD_WIDTH * 1.45, borderRadius: 12, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  coverOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  spineEffect: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 8, backgroundColor: 'rgba(0,0,0,0.15)' },
  progressBadge: { position: 'absolute', bottom: -8, right: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  progressBadgeText: { fontSize: 10, fontWeight: '800' },
  cardDetails: { paddingHorizontal: 4, gap: 6 },
  cardTitle: { fontSize: 14, fontWeight: '700', lineHeight: 18 },

  // Progress bar styles
  progressBarContainer: { gap: 4 },
  progressBarTrack: { height: 6, borderRadius: 100, overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 100 },
  progressBarLabel: { fontSize: 11, fontWeight: '700' },

  coverText: {
    position: 'absolute',
    bottom: 12,
    left: 15,
    right: 12,
    fontSize: 14,
    fontWeight: '900',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4
  },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, paddingBottom: 80, gap: 16 },
  emptyBubble: { width: 120, height: 120, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  emptyInner: { width: 80, height: 80, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  importBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, paddingVertical: 14, paddingHorizontal: 28, borderRadius: 999 },
  importBtnText: { color: '#000', fontSize: 15, fontWeight: '700', letterSpacing: 0.2 },
});

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  Dimensions,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';
import { Libro } from '../hooks/useBooks';
import { LinearGradient } from 'expo-linear-gradient';
import { extraerTextoPDF } from '../utils/pdfExtractor';
import { generarResumenGlobal } from '../utils/gemini';

const { height: SCREEN_H } = Dimensions.get('window');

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

interface BookDetailSheetProps {
  visible: boolean;
  onClose: () => void;
  libro: Libro | null;
  onAction: (mode: 'narrar' | 'leer') => void;
}

export default function BookDetailSheet({
  visible,
  onClose,
  libro,
  onAction,
}: BookDetailSheetProps) {
  const { config } = useAppTheme();
  const [loading, setLoading] = useState(false);
  const [resumen, setResumen] = useState('');

  if (!libro) return null;

  const colorIndex = libro.coverColorIndex ?? 0;
  const gradient = COVER_GRADIENTS[colorIndex];

  const handleGetSummary = async () => {
    setLoading(true);
    try {
      const paginas = await extraerTextoPDF(libro.uri);
      const res = await generarResumenGlobal(paginas);
      setResumen(res);
    } catch (err: any) {
      setResumen('Error al generar resumen: ' + (err.message || 'Intente de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  const handleNarrar = () => {
    onAction('narrar');
  };

  const handleLeer = () => {
    onAction('leer');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.dismissArea} 
          activeOpacity={1} 
          onPress={onClose} 
        />
        
        <View style={[styles.sheet, { backgroundColor: config.surface }]}>
          
          <View style={styles.handleContainer}>
            <View style={[styles.handle, { backgroundColor: config.onSurfaceVariant + '40' }]} />
          </View>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
              {/* Cover Preview */}
              <View style={styles.coverPreviewContainer}>
                <LinearGradient
                  colors={gradient as any}
                  style={styles.coverPreview}
                >
                  <Ionicons name="book" size={60} color="rgba(255,255,255,0.3)" />
                </LinearGradient>
              </View>

              <Text style={[styles.bookTitle, { color: config.onSurface }]}>
                {libro.nombre}
              </Text>
              
              <Text style={[styles.bookMeta, { color: config.onSurfaceVariant }]}>
                Páginas: {libro.paginas || '??'} · {Math.round((libro.paginaActual || 0) / (libro.paginas || 1) * 100)}% completado
              </Text>

              {/* AI Summary Section */}
              <View style={[styles.summaryBox, { backgroundColor: config.surfaceContainerHigh }]}>
                <View style={styles.summaryHeader}>
                  <Ionicons name="sparkles" size={18} color={config.primary} />
                  <Text style={[styles.summaryTitle, { color: config.primary }]}>Resumen Mágico IA</Text>
                </View>
                
                {loading ? (
                  <ActivityIndicator size="small" color={config.primary} style={{ marginVertical: 10 }} />
                ) : resumen ? (
                  <Text style={[styles.summaryText, { color: config.onSurface }]}>{resumen}</Text>
                ) : (
                  <TouchableOpacity onPress={handleGetSummary} style={styles.summaryEmpty}>
                    <Text style={[styles.summaryEmptyText, { color: config.onSurfaceVariant }]}>
                      Toca para descubrir de qué trata este libro con IA.
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <TouchableOpacity 
                  style={[styles.mainAction, { backgroundColor: config.primary }]} 
                  onPress={handleNarrar}
                  activeOpacity={0.7}
                >
                  <Ionicons name="play-circle" size={24} color="#000" />
                  <Text style={styles.mainActionText}>Narrar Audiolibro</Text>
                </TouchableOpacity>

                <View style={styles.secondaryActions}>
                  <TouchableOpacity 
                    style={[styles.secAction, { backgroundColor: config.surfaceContainer }]}
                    onPress={handleLeer}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="reader-outline" size={22} color={config.onSurface} />
                    <Text style={[styles.secActionText, { color: config.onSurface }]}>Solo Leer</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.secAction, { backgroundColor: config.surfaceContainer }]}
                    onPress={onClose}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close-outline" size={22} color={config.onSurface} />
                    <Text style={[styles.secActionText, { color: config.onSurface }]}>Cerrar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    height: SCREEN_H * 0.8,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 15,
  },
  handle: {
    width: 45,
    height: 5,
    borderRadius: 3,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 28,
    alignItems: 'center',
    paddingBottom: 50,
  },
  coverPreviewContainer: {
    width: 140,
    height: 200,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  coverPreview: {
    flex: 1,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  bookTitle: {
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
  },
  bookMeta: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 25,
  },
  summaryBox: {
    width: '100%',
    padding: 20,
    borderRadius: 24,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  summaryText: {
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '500',
  },
  summaryEmpty: {
    paddingVertical: 10,
  },
  summaryEmptyText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: 12,
  },
  mainAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 20,
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  mainActionText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#000',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 12,
  },
  secAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 20,
    gap: 8,
  },
  secActionText: {
    fontSize: 15,
    fontWeight: '700',
  },
});

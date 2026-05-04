import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';

const { height: SCREEN_H } = Dimensions.get('window');

interface ExplanationBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  loading: boolean;
  title: string;
  word?: string;
  explanation: string;
  type: 'word' | 'page';
}

export default function ExplanationBottomSheet({
  visible,
  onClose,
  loading,
  title,
  word,
  explanation,
  type,
}: ExplanationBottomSheetProps) {
  const { config } = useAppTheme();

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
        
        <View style={[styles.sheet, { backgroundColor: config.surface + 'F5' }]}>
          <BlurView intensity={40} style={StyleSheet.absoluteFill} />
          
          {/* Handle */}
          <View style={styles.handleContainer}>
            <View style={[styles.handle, { backgroundColor: config.onSurfaceVariant + '40' }]} />
          </View>

          <View style={styles.content}>
            <View style={styles.header}>
              <View style={[styles.iconContainer, { backgroundColor: config.primary + '20' }]}>
                <Ionicons 
                  name={type === 'word' ? 'book-outline' : 'sparkles-outline'} 
                  size={24} 
                  color={config.primary} 
                />
              </View>
              <Text style={[styles.title, { color: config.onSurface }]}>
                {title}
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close-circle" size={28} color={config.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={config.primary} />
                <Text style={[styles.loadingText, { color: config.onSurfaceVariant }]}>
                  Consultando al sabio Gemini...
                </Text>
              </View>
            ) : (
              <View style={styles.resultContainer}>
                {word && (
                  <Text style={[styles.wordSelected, { color: config.primary }]}>
                    "{word}"
                  </Text>
                )}
                
                <View style={[styles.explanationCard, { backgroundColor: config.surfaceContainerHigh }]}>
                  <Text style={[styles.explanationText, { color: config.onSurface }]}>
                    {explanation || 'No se pudo obtener una explicación en este momento.'}
                  </Text>
                </View>

                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: config.primary }]} 
                  onPress={onClose}
                >
                  <Text style={styles.actionBtnText}>Entendido</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    minHeight: SCREEN_H * 0.4,
    maxHeight: SCREEN_H * 0.7,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: 'hidden',
    paddingBottom: 40,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  content: {
    paddingHorizontal: 25,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  closeBtn: {
    padding: 4,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 15,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  resultContainer: {
    gap: 15,
  },
  wordSelected: {
    fontSize: 24,
    fontWeight: '800',
    fontStyle: 'italic',
    marginBottom: 5,
  },
  explanationCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  explanationText: {
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '400',
  },
  actionBtn: {
    marginTop: 15,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  actionBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
});

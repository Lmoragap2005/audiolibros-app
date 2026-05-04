import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  ScrollView,
  StatusBar,
  Dimensions,
  ImageBackground,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSpeech } from './hooks/useSpeech';
import { extraerTextoPDF } from './utils/pdfExtractor';
import { useAppTheme } from './context/ThemeContext';
import { useStats } from './context/StatsContext';
import { BlurView } from 'expo-blur';
import { useBooks } from './hooks/useBooks';
import ExplanationBottomSheet from './components/ExplanationBottomSheet';
import { obtenerExplicacion, explicarFragmento, traducirTexto } from './utils/gemini';

const { width: SCREEN_W } = Dimensions.get('window');

export default function LectorScreen() {
  const params = useLocalSearchParams<{ id: string; uri: string; nombre: string; mode?: 'narrar' | 'leer' }>();
  const pdfUri = params.uri || '';
  const bookId = params.id;
  const initialMode = params.mode || 'leer';

  const { config, customBg, bgBlur, bgOpacity } = useAppTheme();
  const { addMinutes } = useStats();
  const { libros, actualizarProgreso } = useBooks();

  const libroActual = libros.find(l => l.id === bookId);

  const [paginas, setPaginas] = useState<string[]>([]);
  const [paginaActual, setPaginaActual] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [selectedVoice, setSelectedVoice] = useState<string | undefined>(undefined);
  const [showVoices, setShowVoices] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);

  // Estados para la IA y Explicaciones
  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetContent, setSheetContent] = useState('');
  const [sheetWord, setSheetWord] = useState<string | undefined>(undefined);
  const [sheetType, setSheetType] = useState<'word' | 'page'>('word');

  // Estados para Traducción
  const [showLanguages, setShowLanguages] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [targetLang, setTargetLang] = useState<string | null>(null);
  const [paginasTraducidas, setPaginasTraducidas] = useState<Record<number, string>>({});
  const [showOriginal, setShowOriginal] = useState(true);

  const scrollRef = useRef<ScrollView>(null);
  const pageOffsets = useRef<number[]>([]);

  const { isPlaying, voices, currentWordRange, speak, stop, pause, resume } = useSpeech();

  // Filtrar voces para ofrecer solo 1 masculina y 1 femenina "premium"
  const getPremiumVoices = useCallback(() => {
    const currentLang = targetLang ? 'en' : 'es'; // Simplificación: si está traducido a X, buscar voces de X
    const filtered = voices.filter(v => v.language.startsWith(currentLang));
    
    // Heurística simple para género (muy dependiente del sistema)
    const femaleKeywords = ['femenino', 'female', 'mujered', 'helena', 'lucia', 'monica', 'paulinas', 'samantha', 'victoria', 'zira'];
    const maleKeywords = ['masculino', 'male', 'david', 'jorge', 'pablo', 'sergio', 'daniel', 'marcus', 'joaquin'];

    const bestFemale = filtered.find(v => femaleKeywords.some(k => v.name.toLowerCase().includes(k))) || filtered[0];
    const bestMale = filtered.find(v => maleKeywords.some(k => v.name.toLowerCase().includes(k))) || filtered[1] || filtered[0];

    return { bestMale, bestFemale };
  }, [voices, targetLang]);

  const { bestMale, bestFemale } = getPremiumVoices();

  // Seleccionar la mejor voz por defecto al cargar (Femenina por defecto suele ser más natural en TTS)
  useEffect(() => {
    if (!selectedVoice && bestFemale) {
      setSelectedVoice(bestFemale.id);
    }
  }, [bestFemale, selectedVoice]);

  // Tracking de tiempo
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (isPlaying) {
      startTimeRef.current = Date.now();
    } else {
      if (startTimeRef.current) {
        const elapsedMs = Date.now() - startTimeRef.current;
        const minutes = elapsedMs / (1000 * 60);
        if (minutes > 0.01) {
          addMinutes(minutes);
        }
        startTimeRef.current = null;
      }
    }
  }, [isPlaying]);

  // Cargar el PDF
  useEffect(() => {
    if (!pdfUri) {
      setError('No se recibió la URI del PDF.');
      setCargando(false);
      return;
    }
    let cancelled = false;
    async function cargar() {
      try {
        setCargando(true);
        setError('');
        const textoExtraido = await extraerTextoPDF(pdfUri);
          if (!cancelled) {
            setPaginas(textoExtraido);

            let initialPage = 0;
            if (libroActual?.paginaActual !== undefined) {
              initialPage = libroActual.paginaActual;
              setPaginaActual(initialPage);
            }

            if (bookId && (!libroActual?.paginas || libroActual.paginas !== textoExtraido.length)) {
              actualizarProgreso(bookId, initialPage);
            }

            // Si el modo es 'narrar', empezar automáticamente después de un breve delay para que cargue el texto
            if (initialMode === 'narrar') {
              setTimeout(() => {
                if (!cancelled) {
                  const texto = textoExtraido[initialPage];
                  if (texto) speak(texto, selectedVoice, speedMultiplier);
                }
              }, 1000);
            }

            // Scroll a la página guardada inicial
            setTimeout(() => {
              if (!cancelled && pageOffsets.current[initialPage] !== undefined) {
                scrollRef.current?.scrollTo({ y: pageOffsets.current[initialPage], animated: false });
              }
            }, 500);
          }
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'Error al extraer texto del PDF.');
      } finally {
        if (!cancelled) setCargando(false);
      }
    }
    cargar();
    return () => { cancelled = true; };
  }, [pdfUri, bookId]);

  const totalPaginas = paginas.length;
  const progreso = totalPaginas > 0 ? ((paginaActual + 1) / totalPaginas) * 100 : 0;

  // Track current page from scroll position using layout measurements
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const viewportH = event.nativeEvent.layoutMeasurement.height;

    // Determine which page divider the user is at
    if (pageOffsets.current.length > 0) {
      let currentPage = 0;
      // Ajuste: usar el centro del viewport para mayor precisión
      const anchorY = y + viewportH * 0.4;
      
      for (let i = 0; i < pageOffsets.current.length; i++) {
        if (pageOffsets.current[i] <= anchorY) {
          currentPage = i;
        } else {
          break;
        }
      }
      if (currentPage !== paginaActual) {
        setPaginaActual(currentPage);
      }
    }
  }, [paginaActual, pageOffsets]);

  // Actualizar guardado de progreso al cambiar de página
  useEffect(() => {
    if (bookId && totalPaginas > 0 && !cargando) {
      actualizarProgreso(bookId, paginaActual);
    }
  }, [paginaActual, bookId, totalPaginas, cargando]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      const textoActual = paginas[paginaActual] || '';
      if (!textoActual) return;
      speak(textoActual, selectedVoice, speedMultiplier);
    }
  }, [isPlaying, paginas, paginaActual, selectedVoice, speedMultiplier, pause, speak]);

  const navigateToPage = useCallback((direction: 'prev' | 'next') => {
    stop();
    const newPage = direction === 'prev'
      ? Math.max(0, paginaActual - 1)
      : Math.min(totalPaginas - 1, paginaActual + 1);

    setPaginaActual(newPage);

    // Scroll to that page's offset
    if (pageOffsets.current[newPage] !== undefined && scrollRef.current) {
      scrollRef.current.scrollTo({ y: pageOffsets.current[newPage], animated: true });
    }
  }, [stop, paginaActual, totalPaginas]);

  const cycleSpeed = useCallback(() => {
    setSpeedMultiplier(prev => {
      if (prev >= 2.0) return 0.5;
      return prev + 0.25;
    });
  }, []);

  // Handlers para la IA
  const handleWordLongPress = useCallback(async (word: string, context: string) => {
    // 1. Detener reproducción
    stop();
    
    // 2. Preparar UI
    setSheetWord(word);
    setSheetTitle('Explicación de Palabra');
    setSheetType('word');
    setSheetContent('');
    setSheetLoading(true);
    setSheetVisible(true);

    try {
      const exp = await obtenerExplicacion(word, context);
      setSheetContent(exp);
    } catch (err: any) {
      setSheetContent(err.message || 'Error al obtener la explicación.');
    } finally {
      setSheetLoading(false);
    }
  }, [stop]);

  const handleExplainPage = useCallback(async () => {
    const textoPagina = paginas[paginaActual] || '';
    if (!textoPagina) return;

    stop();
    setSheetWord(undefined);
    setSheetTitle('¿Qué está pasando aquí?');
    setSheetType('page');
    setSheetContent('');
    setSheetLoading(true);
    setSheetVisible(true);

    try {
      const exp = await explicarFragmento(textoPagina);
      setSheetContent(exp);
    } catch (err: any) {
      setSheetContent(err.message || 'Error al resumir la página.');
    } finally {
      setSheetLoading(false);
    }
  }, [paginas, paginaActual, stop]);

  const handleTranslatePage = useCallback(async (lang: string) => {
    const textoOriginal = paginas[paginaActual] || '';
    if (!textoOriginal) return;

    // Si ya está traducida, simplemente mostrarla
    if (paginasTraducidas[paginaActual] && targetLang === lang) {
      setShowOriginal(false);
      setShowLanguages(false);
      return;
    }

    setTranslating(true);
    setShowLanguages(false);
    stop();

    try {
      const trad = await traducirTexto(textoOriginal, lang);
      setPaginasTraducidas(prev => ({ ...prev, [paginaActual]: trad }));
      setTargetLang(lang);
      setShowOriginal(false);
    } catch (err: any) {
      setError('Error al traducir: ' + err.message);
    } finally {
      setTranslating(false);
    }
  }, [paginas, paginaActual, paginasTraducidas, targetLang, stop]);

  const toggleOriginal = () => {
    setShowOriginal(!showOriginal);
  };

  // Función para renderizar texto con resaltado para la página actual e interactividad
  const renderHighlightedText = (text: string, pageIndex: number) => {
    if (!text) return null;

    // Separamos por palabras para que sean clickeables
    // Usamos una regex que conserve espacios para no perder el formato
    const words = text.split(/(\s+)/);
    let currentPos = 0;

    return (
      <Text style={[styles.textoLectura, { color: config.onSurface + 'E6' }]}>
        {words.map((word, idx) => {
          const start = currentPos;
          const end = currentPos + word.length;
          currentPos = end;

          const isTokenHighlighted = 
            pageIndex === paginaActual && 
            isPlaying && 
            currentWordRange.start <= start && 
            currentWordRange.end >= end &&
            word.trim().length > 0;

          return (
            <Text
              key={idx}
              style={[
                isTokenHighlighted && [styles.highlight, { backgroundColor: config.primary + '4D', color: config.primary }]
              ]}
              onLongPress={() => {
                if (word.trim().length > 0) {
                  // Limpiamos la palabra de puntuación para que la IA la entienda mejor
                  const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").trim();
                  handleWordLongPress(cleanWord, text);
                }
              }}
              delayLongPress={300}
            >
              {word}
            </Text>
          );
        })}
      </Text>
    );
  };

  const Container = (customBg ? ImageBackground : View) as any;
  const containerProps = customBg
    ? { source: { uri: customBg }, style: styles.container }
    : { style: [styles.container, { backgroundColor: config.surface }] };

  return (
    <Container {...containerProps}>
      {customBg && (
        <BlurView intensity={bgBlur} style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,0,0,${bgOpacity})` }]} />
      )}
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => { stop(); router.back(); }} style={styles.topBtn}>
          <Ionicons name="arrow-back" size={22} color={config.primary} />
        </TouchableOpacity>

        <View style={styles.topbarCenter}>
          <Text style={[styles.topbarTitle, { color: config.primary }]} numberOfLines={1}>
            {params.nombre || 'Leyendo'}
          </Text>
          {totalPaginas > 0 && (
            <Text style={[styles.pageIndicator, { color: config.onSurfaceVariant }]}>
              {targetLang && !showOriginal ? `Traducción (${targetLang})` : `Pág. ${paginaActual + 1} de ${totalPaginas}`}
            </Text>
          )}
        </View>

        <TouchableOpacity onPress={() => setShowOriginal(!showOriginal)} style={[styles.topBtn, !targetLang && { opacity: 0 }]}>
          <Ionicons name={showOriginal ? "language" : "document-text"} size={20} color={config.primary} />
        </TouchableOpacity>
      </View>

      {/* Main Content - Continuous Scroll */}
      {cargando ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={config.primary} />
          <Text style={[styles.loadingTitle, { color: config.onSurface }]}>Analizando y extrayendo páginas...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={config.primary} />
          <Text style={[styles.errorText, { color: config.onSurface }]}>{error}</Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.textContentPad}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={100}
        >
          {paginas.map((texto, index) => (
            <View
              key={index}
              onLayout={(e) => {
                pageOffsets.current[index] = e.nativeEvent.layout.y;
              }}
              style={styles.pageBlock}
            >
              {/* Page divider */}
              <View style={styles.pageDivider}>
                <View style={[styles.dividerLine, { backgroundColor: config.outlineVariant + '30' }]} />
                <Text style={[styles.chapterLabel, { color: config.primary + '80' }]}>PÁGINA {index + 1}</Text>
                <View style={[styles.dividerLine, { backgroundColor: config.outlineVariant + '30' }]} />
              </View>

              {/* Page text */}
              {renderHighlightedText(
                (!showOriginal && paginasTraducidas[index]) ? paginasTraducidas[index] : texto, 
                index
              )}

              {/* Spacer between pages */}
              {index < paginas.length - 1 && <View style={{ height: 60 }} />}
            </View>
          ))}
          <View style={{ height: 300 }} />
        </ScrollView>
      )}

      {/* Voice Selection - Simplified */}
      {showVoices && (
        <View style={[styles.voicePanel, { backgroundColor: config.surfaceContainer + 'F0', borderColor: config.outlineVariant + '30' }]}>
          <Text style={[styles.voicePanelTitle, { color: config.onSurface }]}>Voz del Narrador</Text>
          
          <View style={styles.modernVoiceContainer}>
            <TouchableOpacity 
              style={[styles.modernVoiceBtn, selectedVoice === bestMale?.id && { backgroundColor: config.primary + '33', borderColor: config.primary }]}
              onPress={() => { setSelectedVoice(bestMale?.id); setShowVoices(false); if (isPlaying) stop(); }}
            >
              <Ionicons name="man-outline" size={24} color={config.onSurface} />
              <Text style={[styles.modernVoiceLabel, { color: config.onSurface }]}>Masculina</Text>
              <Text style={[styles.modernVoiceBadge, { color: config.primary }]}>Premium ✨</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.modernVoiceBtn, selectedVoice === bestFemale?.id && { backgroundColor: config.primary + '33', borderColor: config.primary }]}
              onPress={() => { setSelectedVoice(bestFemale?.id); setShowVoices(false); if (isPlaying) stop(); }}
            >
              <Ionicons name="woman-outline" size={24} color={config.onSurface} />
              <Text style={[styles.modernVoiceLabel, { color: config.onSurface }]}>Femenina</Text>
              <Text style={[styles.modernVoiceBadge, { color: config.primary }]}>Premium ✨</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Language Selection */}
      {showLanguages && (
        <View style={[styles.voicePanel, { backgroundColor: config.surfaceContainer + 'F0', borderColor: config.outlineVariant + '30' }]}>
          <Text style={[styles.voicePanelTitle, { color: config.onSurface }]}>Traducir a...</Text>
          <View style={styles.langGrid}>
            {['Español', 'English', 'Français', 'Deutsch', 'Italiano', 'Português'].map(lang => (
              <TouchableOpacity 
                key={lang} 
                style={[styles.langItem, { backgroundColor: config.surfaceContainerHigh }]}
                onPress={() => handleTranslatePage(lang)}
              >
                <Text style={{ color: config.onSurface, fontWeight: '700' }}>{lang}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {translating && (
        <View style={styles.translatingOverlay}>
          <BlurView intensity={20} style={StyleSheet.absoluteFill} />
          <ActivityIndicator color={config.primary} size="large" />
          <Text style={{ color: '#fff', marginTop: 10, fontWeight: '700' }}>Traduciendo con IA...</Text>
        </View>
      )}

      {/* Player */}
      {!cargando && !error && (
        <View style={styles.playerArea}>
          <View style={styles.progressSection}>
            <View style={[styles.progressTrack, { backgroundColor: config.surfaceContainer }]}>
              <View style={[styles.progressFill, { width: `${progreso}%`, backgroundColor: config.primary }]} />
            </View>
          </View>

          <View style={[styles.glassPill, { backgroundColor: 'rgba(24,25,32,0.9)', borderColor: config.outlineVariant + '30' }]}>
            <TouchableOpacity onPress={() => navigateToPage('prev')} disabled={paginaActual <= 0} style={styles.pillBtn}>
              <Ionicons name="play-back" size={22} color={config.onSurface} style={{ opacity: paginaActual <= 0 ? 0.3 : 1 }} />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.playBtn, { backgroundColor: config.primary }]} onPress={togglePlay} activeOpacity={0.8}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color="#000" style={{ marginLeft: isPlaying ? 0 : 4 }} />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigateToPage('next')} disabled={paginaActual >= totalPaginas - 1} style={styles.pillBtn}>
              <Ionicons name="play-forward" size={22} color={config.onSurface} style={{ opacity: paginaActual >= totalPaginas - 1 ? 0.3 : 1 }} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.pillBtn} onPress={cycleSpeed}>
              <Text style={[styles.speedText, { color: config.onSurface }]}>{speedMultiplier}x</Text>
            </TouchableOpacity>
            
            <View style={[styles.pillDivider, { backgroundColor: config.outlineVariant + '40' }]} />

            <TouchableOpacity style={styles.magicBtn} onPress={() => setShowLanguages(!showLanguages)}>
              <Ionicons name="language" size={20} color={config.onSurface} style={targetLang && { color: config.primary }} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.magicBtn} onPress={handleExplainPage}>
              <Ionicons name="sparkles" size={20} color={config.primary} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ExplanationBottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        loading={sheetLoading}
        title={sheetTitle}
        word={sheetWord}
        explanation={sheetContent}
        type={sheetType}
      />
    </Container>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topbar: { flexDirection: 'row', alignItems: 'center', paddingTop: 60, paddingBottom: 15, paddingHorizontal: 20 },
  topBtn: { padding: 10, borderRadius: 999 },
  topbarCenter: { flex: 1, alignItems: 'center' },
  topbarTitle: { fontSize: 18, fontWeight: '600', textAlign: 'center', fontStyle: 'italic' },
  pageIndicator: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, gap: 15 },
  loadingTitle: { fontSize: 16, marginTop: 10, textAlign: 'center' },
  errorText: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  textContentPad: { paddingHorizontal: 25, paddingTop: 10 },
  pageBlock: { },
  pageDivider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1 },
  chapterLabel: { fontSize: 10, letterSpacing: 3, fontWeight: '700' },
  textoLectura: { fontSize: 20, lineHeight: 36, letterSpacing: 0.2 },
  highlight: { borderRadius: 4, paddingHorizontal: 2 },
  playerArea: { position: 'absolute', bottom: 40, left: 20, right: 20 },
  progressSection: { marginBottom: 15 },
  progressTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  glassPill: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderRadius: 40, padding: 10, borderWidth: 1 },
  pillBtn: { padding: 12 },
  playBtn: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
  speedText: { fontSize: 13, fontWeight: '700' },
  voicePanel: { position: 'absolute', top: 120, left: 20, right: 20, borderRadius: 20, padding: 20, zIndex: 100, borderWidth: 1 },
  voicePanelTitle: { fontSize: 16, fontWeight: '700', marginBottom: 15 },
  voiceCard: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: 'transparent' },
  voiceName: { fontSize: 14, fontWeight: '600' },
  voiceType: { fontSize: 11, marginTop: 2 },
  noVoices: { fontSize: 14, textAlign: 'center', padding: 20 },
  pillDivider: { width: 1, height: 24, marginHorizontal: 5 },
  magicBtn: { padding: 10, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  modernVoiceContainer: { flexDirection: 'row', gap: 12, marginTop: 10 },
  modernVoiceBtn: { flex: 1, alignItems: 'center', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  modernVoiceLabel: { fontSize: 13, fontWeight: '800', marginTop: 8 },
  modernVoiceBadge: { fontSize: 10, fontWeight: '700', marginTop: 2, textTransform: 'uppercase' },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  langItem: { width: '47%', paddingVertical: 15, alignItems: 'center', borderRadius: 15 },
  translatingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
});

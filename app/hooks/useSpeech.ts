import { useState, useEffect, useCallback, useRef } from 'react';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

export interface VoiceOption {
  id: string;
  name: string;
  language: string;
  quality: string;
}

export function useSpeech() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [currentWordRange, setCurrentWordRange] = useState({ start: 0, end: 0 });
  
  const fallbackTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isActuallyPlayingRef = useRef(false);

  const clearFallback = () => {
    if (fallbackTimerRef.current) {
      clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  useEffect(() => {
    async function loadVoices() {
      let availableVoices: Speech.Voice[] = [];
      try {
        if (Speech.getAvailableVoicesAsync) {
          availableVoices = await Speech.getAvailableVoicesAsync();
        }
        if (availableVoices.length === 0 && Platform.OS === 'web' && 'speechSynthesis' in window) {
          availableVoices = window.speechSynthesis.getVoices() as any;
        }
      } catch (e) {
        console.warn('Error loading voices', e);
      }

      const formatted = availableVoices
        .filter(v => v.language?.startsWith('es') || v.language?.startsWith('en'))
        .map(v => {
          const nameLower = (v.name || '').toLowerCase();
          const isHighQuality =
            (v as any).quality === 'Premium' ||
            (v as any).quality === 'Enhanced' ||
            nameLower.includes('enhanced') ||
            nameLower.includes('premium') ||
            nameLower.includes('natural') ||
            nameLower.includes('neural') ||
            nameLower.includes('multilingual');
          return {
            id: v.identifier || v.name || '',
            name: v.name || v.identifier || 'Voz',
            language: v.language || '',
            quality: isHighQuality ? 'Voz Ultra Realista ✨' : 'Estándar',
          };
        })
        .filter(v => v.id.length > 0)
        .sort((a, b) => {
          const aH = a.quality.includes('Ultra');
          const bH = b.quality.includes('Ultra');
          if (aH && !bH) return -1;
          if (!aH && bH) return 1;
          return 0;
        });

      if (formatted.length > 0) {
        setVoices(formatted);
      }
    }

    loadVoices();

    if (Platform.OS === 'web' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      try { Speech.stop(); } catch (e) { /* ignore */ }
      clearFallback();
      if (Platform.OS === 'web' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const speak = useCallback((text: string, voiceId?: string, rate: number = 1.0) => {
    clearFallback();
    try { Speech.stop(); } catch (e) { /* ignore */ }

    setIsPlaying(true);
    isActuallyPlayingRef.current = true;
    setCurrentWordRange({ start: 0, end: 0 });

    let boundaryFired = false;

    const startFallback = () => {
      if (boundaryFired || !isActuallyPlayingRef.current) return;
      const words = text.split(/(\s+)/);
      let currentIndex = 0;
      let wordCursor = 0;
      fallbackTimerRef.current = setInterval(() => {
        if (wordCursor >= words.length || !isActuallyPlayingRef.current) {
          clearFallback();
          return;
        }
        const currentWord = words[wordCursor];
        if (currentWord.trim().length > 0) {
          setCurrentWordRange({ start: currentIndex, end: currentIndex + currentWord.length });
        }
        currentIndex += currentWord.length;
        wordCursor++;
      }, Math.round(380 / rate));
    };

    try {
      Speech.speak(text, {
        voice: voiceId,
        rate: Math.min(Math.max(rate, 0.1), 2.0),
        pitch: 1.0,
        language: 'es-ES',
        onBoundary: (event: any) => {
          boundaryFired = true;
          clearFallback();
          const { charIndex, charLength } = event as any;
          if (typeof charIndex === 'number' && typeof charLength === 'number') {
            setCurrentWordRange({ start: charIndex, end: charIndex + charLength });
          }
        },
        onDone: () => {
          setIsPlaying(false);
          isActuallyPlayingRef.current = false;
          setCurrentWordRange({ start: 0, end: 0 });
          clearFallback();
        },
        onStopped: () => {
          setIsPlaying(false);
          isActuallyPlayingRef.current = false;
          setCurrentWordRange({ start: 0, end: 0 });
          clearFallback();
        },
        onError: () => {
          setIsPlaying(false);
          isActuallyPlayingRef.current = false;
          clearFallback();
        },
      });
    } catch (e) {
      console.warn('Speech.speak error:', e);
      setIsPlaying(false);
      isActuallyPlayingRef.current = false;
    }

    setTimeout(() => {
      if (!boundaryFired && isActuallyPlayingRef.current) {
        startFallback();
      }
    }, 1200);
  }, []);

  const stop = useCallback(() => {
    isActuallyPlayingRef.current = false;
    clearFallback();
    try { Speech.stop(); } catch (e) { /* ignore */ }
    setIsPlaying(false);
    setCurrentWordRange({ start: 0, end: 0 });
  }, []);

  // Pause: on Android Speech.pause() is unreliable, so we just stop
  const pause = useCallback(() => {
    isActuallyPlayingRef.current = false;
    clearFallback();
    try {
      if (Platform.OS === 'ios') {
        Speech.pause();
      } else {
        Speech.stop();
      }
    } catch (e) {
      try { Speech.stop(); } catch (_) { /* ignore */ }
    }
    setIsPlaying(false);
  }, []);

  const resume = useCallback(() => {
    isActuallyPlayingRef.current = true;
    try { Speech.resume(); } catch (e) { /* ignore */ }
    setIsPlaying(true);
  }, []);

  return { isPlaying, voices, currentWordRange, speak, stop, pause, resume };
}

import { useState, useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import { Platform } from 'react-native';

export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      // Limpiar recursos al desmontar
      detener();
    };
  }, []);

  const iniciarReproduccion = async (uriOrBase64: string) => {
    setIsLoading(true);
    try {
      await detener(); // Detenemos cualquier audio antes

      if (Platform.OS === 'web') {
        // En la web es más fácil y directo usar la etiqueta Audio de HTML5 nativa
        htmlAudioRef.current = new window.Audio(uriOrBase64);
        htmlAudioRef.current.onended = () => setIsPlaying(false);
        htmlAudioRef.current.play();
        setIsPlaying(true);
      } else {
        // En móviles Android/iOS usamos expo-av
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: uriOrBase64 },
          { shouldPlay: true }
        );
        newSound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded) {
            setIsPlaying(status.isPlaying);
            if (status.didJustFinish) {
              setIsPlaying(false);
            }
          }
        });
        setSound(newSound);
      }
    } catch (e) {
      console.error('Error al reproducir audio:', e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  const pausar = async () => {
    if (Platform.OS === 'web' && htmlAudioRef.current) {
      if (isPlaying) {
        htmlAudioRef.current.pause();
      } else {
        htmlAudioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    } else if (sound) {
      if (isPlaying) {
        await sound.pauseAsync();
      } else {
        await sound.playAsync();
      }
    }
  };

  const detener = async () => {
    if (Platform.OS === 'web' && htmlAudioRef.current) {
      htmlAudioRef.current.pause();
      htmlAudioRef.current.currentTime = 0;
      htmlAudioRef.current = null;
    } else if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
      setSound(null);
    }
    setIsPlaying(false);
  };

  return { isPlaying, isLoading, play: iniciarReproduccion, pause: pausar, stop: detener };
}

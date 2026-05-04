import * as FileSystem from 'expo-file-system';
const { cacheDirectory, writeAsStringAsync } = FileSystem as any;
import { Platform } from 'react-native';

export const VOICES = {
  george: { id: 'JBFqnCBcs6Ba4VNUGTZn', name: 'George', type: 'Serio y Calmado' },
  fin: { id: 'D38z5RcWu1voky8WS1ja', name: 'Fin', type: 'Irlandés Antiguo / Gracioso' },
  rachel: { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', type: 'Voz Femenina Suave' },
  clyde: { id: '2EiwWnXFnvU5JabPnv8n', name: 'Clyde', type: 'Veterano de Guerra / Épico' },
};

export async function generarAudioTTS(texto: string, apiKey: string, voiceId: string = VOICES.george.id): Promise<string> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
      },
      body: JSON.stringify({
        text: texto,
        model_id: 'eleven_multilingual_v2', // Usa el modelo multilingüe para que pronuncie bien el español
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail?.message || `Error status: ${response.status}`);
    }

    // Convertimos la respuesta (audio binario) en un Blob
    const blob = await response.blob();

    // Creamos una URL local para reproducir ese Blob sin saturar el Bridge de React Native
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = async () => {
        if (typeof reader.result === 'string') {
          if (Platform.OS === 'web') {
            resolve(reader.result); // En la web, el visor de HTML5 soporta Base64 gigantes sin problemas
          } else {
            try {
              // Extraer solo la data Base64
              const base64Data = reader.result.split(',')[1];
              // Guardarlo temporalmente en dispositivo usando expo-file-system
              const fileUri = `${cacheDirectory}tts_audio_${Date.now()}.mp3`;
              await FileSystem.writeAsStringAsync(fileUri, base64Data, {
                encoding: 'base64' as any,
              });
              resolve(fileUri);
            } catch (e) {
              reject(new Error('Error al guardar el audio localmente.'));
            }
          }
        } else {
          reject(new Error('No se pudo convertir el audio a formato leíble.'));
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error: any) {
    console.error('Error en generarAudioTTS:', error);
    throw new Error(error.message || 'Error al conectar con ElevenLabs.');
  }
}

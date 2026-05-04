import { GoogleGenAI } from '@google/genai';
import { CONFIG } from './config';

export async function obtenerExplicacion(palabra: string, contexto: string): Promise<string> {
  const apiKey = CONFIG.GEMINI_API_KEY;
  if (!apiKey) throw new Error('No se encontró la API Key de Gemini.');

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      Eres un asistente de lectura infantil / juvenil integrado en una aplicación de audiolibros.
      Tu tarea es explicar el significado de la palabra "${palabra}" basándote exactamente en este fragmento del libro:
      
      "${contexto}"
      
      Instrucciones:
      1. Da una explicación súper sencilla y en un vocabulario fácil de entender.
      2. Que sea máximo 2 o 3 oraciones.
      3. No añadas introducciones como "Claro, significa..." Ve directo al grano.
      4. Si la palabra tiene varios significados, usa solo el que encaje con el contexto enviado.
      5. Sé amable pero conciso.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash', // Usando la versión estable actual
      contents: prompt,
      config: {
        temperature: 0.3,
      }
    });

    if (response.text) {
      return response.text.trim();
    } else {
      throw new Error('La respuesta de Gemini vino vacía.');
    }
  } catch (error: any) {
    console.error('Error en obtenerExplicacion:', error);
    throw new Error(error.message || 'Hubo un error al tratar de conectarse con el asistente IA.');
  }
}

export async function explicarFragmento(contexto: string): Promise<string> {
  const apiKey = CONFIG.GEMINI_API_KEY;
  if (!apiKey) throw new Error('No se encontró la API Key de Gemini.');

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      Eres un narrador amable que ayuda a niños y jóvenes a entender mejor sus libros.
      Acaban de leer el siguiente fragmento:

      "${contexto}"

      Instrucciones:
      1. Explica de forma breve y emocionante qué está pasando en este momento de la historia.
      2. Usa un lenguaje que un niño de 10-12 años entienda perfectamente.
      3. No resumas aburridamente, hazlo sonar como una charla entre amigos.
      4. Máximo 4 oraciones.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: prompt,
      config: {
        temperature: 0.7, // Un poco más de creatividad para el resumen
      }
    });

    if (response.text) {
      return response.text.trim();
    } else {
      throw new Error('La respuesta de Gemini vino vacía.');
    }
  } catch (error: any) {
    console.error('Error en explicarFragmento:', error);
    throw new Error(error.message || 'Error al conectar con el asistente de IA.');
  }
}

export async function generarResumenGlobal(paginas: string[]): Promise<string> {
  const apiKey = CONFIG.GEMINI_API_KEY;
  if (!apiKey) throw new Error('No se encontró la API Key de Gemini.');

  try {
    const ai = new GoogleGenAI({ apiKey });

    // Tomamos una muestra de páginas para no saturar el contexto
    // Principio (clave para intro), mitad (desarrollo), final (conclusión)
    const total = paginas.length;
    let muestra = "";

    if (total <= 5) {
      muestra = paginas.join("\n\n");
    } else {
      const inicio = paginas.slice(0, 3).join("\n\n");
      const mitad = paginas[Math.floor(total / 2)];
      const final = paginas.slice(-2).join("\n\n");
      muestra = `[INICIO DEL LIBRO]\n${inicio}\n\n[FRAGMENTO INTERMEDIO]\n${mitad}\n\n[FINAL DEL LIBRO]\n${final}`;
    }

    const prompt = `
      Eres un crítico literario experto y entusiasta que le explica libros a jóvenes.
      Basado en estos fragmentos del libro, crea un resumen global cautivador:

      "${muestra}"

      Instrucciones:
      1. Explica de qué trata el libro en general.
      2. Destaca el tema principal o el conflicto sin hacer spoilers del final si es posible, o hazlo de forma muy sutil.
      3. Usa un tono que den ganas de leerlo.
      4. Máximo 6 oraciones.
      5. No uses frases como "Basado en los fragmentos...", ve al grano.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: prompt,
      config: {
        temperature: 0.5,
      }
    });

    if (response.text) {
      return response.text.trim();
    } else {
      throw new Error('La respuesta de Gemini vino vacía.');
    }
  } catch (error: any) {
    console.error('Error en generarResumenGlobal:', error);
    throw new Error(error.message || 'Error al generar el resumen del libro.');
  }
}

/**
 * Traduce un fragmento de texto al idioma especificado.
 */
export async function traducirTexto(texto: string, idiomaDestino: string): Promise<string> {
  const apiKey = CONFIG.GEMINI_API_KEY;
  if (!apiKey) throw new Error('No se encontró la API Key de Gemini.');

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      Eres un traductor literario profesional. Tu objetivo es traducir el siguiente texto al idioma "${idiomaDestino}".
      
      Texto original:
      "${texto}"

      Instrucciones:
      1. Mantén el tono, el estilo y la emoción del autor original.
      2. No añadas notas del traductor ni comentarios.
      3. Asegúrate de que la traducción suene natural y fluida para un lector nativo.
      4. No traduzcas nombres propios a menos que sea estrictamente necesario.
      5. Devuelve ÚNICAMENTE el texto traducido.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: prompt,
      config: {
        temperature: 0.3, // Temperatura baja para mayor fidelidad
      }
    });

    if (response.text) {
      return response.text.trim();
    } else {
      throw new Error('La respuesta de Gemini vino vacía.');
    }
  } catch (error: any) {
    console.error('Error en traducirTexto:', error);
    throw new Error(error.message || 'Error al intentar traducir el texto.');
  }
}

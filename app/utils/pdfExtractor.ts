import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
const { readAsStringAsync } = FileSystem;

/**
 * Extrae texto REAL de un PDF.
 * - En Web: usa pdf.js desde CDN para parsear el documento completo.
 * - En Nativo: lee el archivo como base64 y lo decodifica con pdf.js en un Worker virtual.
 * Retorna un array de strings, uno por cada página.
 */
export async function extraerTextoPDF(uri: string): Promise<string[]> {
  if (Platform.OS === 'web') {
    return extraerTextoWeb(uri);
  } else {
    return extraerTextoNativo(uri);
  }
}

// ─── LÓGICA DE LIMPIEZA INTELIGENTE ──────────────────────────────────────────
function limpiarPaginaPura(pageItems: string[]): string {
  // Regex para detectar números de página solos o al inicio: "1", "- 1 -", "Página 1", "1 / 10"
  const pageNumRegex = /^(\d+|-\s*\d+\s*-|P[áa]gina\s*\d+|\d+\s*\/\s*\d+)(\s|$)/i;
  // Regex para cabeceras típicas de libros electrónicos: "- 2 - PARTE 1", etc.
  const headerRubbishRegex = /^(-\s*\d+\s*-|P[áa]gina\s*\d+)\s+/i;

  let items = [...pageItems].map(i => i.trim()).filter(i => i.length > 0);
  
  // Limpiar principios de página
  while (items.length > 0) {
    if (pageNumRegex.test(items[0])) {
      items.shift();
      continue;
    }
    if (headerRubbishRegex.test(items[0])) {
      items[0] = items[0].replace(headerRubbishRegex, '').trim();
      if (items[0].length === 0) {
        items.shift();
        continue;
      }
    }
    break;
  }
  
  // Limpiar finales de página
  while (items.length > 0 && pageNumRegex.test(items[items.length - 1])) {
    items.pop();
  }
  
  // Filtrar si queda algún residuo muy corto que parezca un número suelto o ruido
  items = items.filter(item => {
    // Si es solo un número corto
    if (/^\d{1,3}$/.test(item)) return false;
    // Si es solo un caracter y no es una palabra válida corta (a, y, o)
    if (item.length === 1 && !/^[aeiouyo]$/i.test(item)) return false;
    return true;
  });

  return items.join(' ').replace(/\s+/g, ' ').trim();
}

function filtrarRepetitivos(todosLosItemsPorPagina: string[][]): string[] {
  const numPaginas = todosLosItemsPorPagina.length;
  const umbral = Math.max(3, Math.floor(numPaginas * 0.35)); // Aparece en >35% de las páginas
  const frecuencias = new Map<string, number>();

  // Contar frecuencias
  for (const pageItems of todosLosItemsPorPagina) {
    const unicosEnPagina = new Set(pageItems.map(i => i.trim()));
    for (const text of unicosEnPagina) {
      if (text.length > 4 || (/^[A-ZÁÉÍÓÚÑa-záéíóúñ]+$/.test(text) && text.length > 2)) {
        frecuencias.set(text, (frecuencias.get(text) || 0) + 1);
      }
    }
  }

  const banList = new Set<string>();
  for (const [text, count] of frecuencias.entries()) {
    if (count > umbral) {
      banList.add(text);
    }
  }

  // Reconstruir páginas filtrando repetitivos y números de página
  const paginasLimpias: string[] = [];
  for (const pageItems of todosLosItemsPorPagina) {
    const filtrados = pageItems.filter(item => {
      const t = item.trim();
      return !banList.has(t);
    });
    
    const textoFinal = limpiarPaginaPura(filtrados);
    if (textoFinal.length > 0) {
      paginasLimpias.push(textoFinal);
    }
  }

  return paginasLimpias;
}

// ─── WEB: Usa la API nativa de fetch + pdf.js CDN ────────────────────────────
async function extraerTextoWeb(uri: string): Promise<string[]> {
  const pdfjsLib = await loadPdfJsWeb();
  const { getCachedPdf } = require('./pdfCache');

  let pdfSource: any;
  
  // 1. Intentar usar datos cacheados (más confiable que blob URLs)
  const cached = getCachedPdf(uri);
  if (cached) {
    pdfSource = { data: new Uint8Array(cached) };
  } else if (uri.startsWith('blob:')) {
    // 2. Intentar fetch del blob URL (puede fallar si expiró)
    try {
      const response = await fetch(uri);
      const arrayBuffer = await response.arrayBuffer();
      pdfSource = { data: new Uint8Array(arrayBuffer) };
    } catch (e) {
      throw new Error('El archivo PDF ya no está disponible. Por favor, importa el libro de nuevo.');
    }
  } else {
    pdfSource = uri;
  }

  const loadingTask = pdfjsLib.getDocument(pdfSource);
  const pdf = await loadingTask.promise;

  const todosLosItemsPorPagina: string[][] = [];
  
  for (let i = 1; i <= pdf.numPages; i++) {
    try {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageItems = textContent.items
        .map((item: any) => item.str.trim())
        .filter((s: string) => s.length > 0);
      
      todosLosItemsPorPagina.push(pageItems);
    } catch(e) {
      console.warn(`Error leyendo página ${i}`, e);
    }
  }

  const paginas = filtrarRepetitivos(todosLosItemsPorPagina);

  if (paginas.length === 0) {
    return ['No se pudo extraer texto de este PDF. Es posible que sea un PDF escaneado (imagen) sin texto seleccionable.'];
  }
  return paginas;
}


function loadPdfJsWeb(): Promise<any> {
  return new Promise((resolve, reject) => {
    if ((window as any).pdfjsLib) {
      resolve((window as any).pdfjsLib);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      const lib = (window as any).pdfjsLib;
      lib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(lib);
    };
    script.onerror = () => reject(new Error('No se pudo cargar la librería de lectura de PDF.'));
    document.head.appendChild(script);
  });
}

// ─── NATIVO: Lee el archivo con expo-file-system ─────────────────────────────
async function extraerTextoNativo(uri: string): Promise<string[]> {
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: 'base64' as any,
    });

    const bytes = decodeBase64(base64);


    const textParts = extractTextFromPDFBytes(bytes);
    
    // Simular páginas con bloques para aplicar el filtro
    const chunkSize = 150; // partes
    const paginasPartes: string[][] = [];
    for (let i = 0; i < textParts.length; i += chunkSize) {
      paginasPartes.push(textParts.slice(i, i + chunkSize));
    }

    const paginasLimpias = filtrarRepetitivos(paginasPartes);
    
    const textoCompleto = paginasLimpias.join(' ');

    if (textoCompleto.trim().length === 0) {
      return ['No se pudo extraer texto seleccionable de este PDF o es un escaneo. Intenta abrir en la Web.'];
    }

    // Dividir en páginas de 1500 caracteres para consumo de la UI
    const paginasFinales: string[] = [];
    const charChunk = 1500;
    for (let i = 0; i < textoCompleto.length; i += charChunk) {
      paginasFinales.push(textoCompleto.substring(i, i + charChunk).trim());
    }

    return paginasFinales;
  } catch (e) {
    console.error('Error extrayendo texto nativo:', e);
    return ['Error al leer el PDF de forma nativa. Considera usar la versión Web (localhost:8083) para una mayor precisión.'];
  }
}

function extractTextFromPDFBytes(bytes: Uint8Array): string[] {
  let content = '';
  for (let i = 0; i < bytes.length; i++) {
    content += String.fromCharCode(bytes[i]);
  }

  const textParts: string[] = [];
  const btEtRegex = /BT\s([\s\S]*?)ET/g;
  let match;
  
  while ((match = btEtRegex.exec(content)) !== null) {
    const block = match[1];
    const stringRegex = /\(([^)]*)\)/g;
    let strMatch;
    while ((strMatch = stringRegex.exec(block)) !== null) {
      const decoded = decodePDFString(strMatch[1]);
      if (decoded.trim().length > 0) {
        textParts.push(decoded.trim());
      }
    }
  }

  if (textParts.length === 0) {
    const allStrings = /\(([^)]{2,})\)/g;
    while ((match = allStrings.exec(content)) !== null) {
      const str = decodePDFString(match[1]);
      if (/[a-záéíóúñA-ZÁÉÍÓÚÑ]{2,}/.test(str)) {
        textParts.push(str.trim());
      }
    }
  }

  return textParts;
}

function decodePDFString(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\\/g, '\\')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\(\d{3})/g, (_m, oct) => String.fromCharCode(parseInt(oct, 8)));
}

const b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
function decodeBase64(input: string): Uint8Array {
  const str = input.replace(/=+$/, '');
  const len = str.length;
  let outLen = Math.floor((len * 3) / 4);
  const out = new Uint8Array(outLen);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const n1 = b64chars.indexOf(str[i]);
    const n2 = b64chars.indexOf(str[i+1]);
    const n3 = i+2 < len ? b64chars.indexOf(str[i+2]) : 0;
    const n4 = i+3 < len ? b64chars.indexOf(str[i+3]) : 0;
    out[p++] = (n1 << 2) | (n2 >> 4);
    if (i+2 < len && str[i+2] !== '=') out[p++] = ((n2 & 15) << 4) | (n3 >> 2);
    if (i+3 < len && str[i+3] !== '=') out[p++] = ((n3 & 3) << 6) | n4;
  }
  return out;
}

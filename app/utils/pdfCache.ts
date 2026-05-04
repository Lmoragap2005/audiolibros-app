// Cache global para PDFs importados en web (las blob URLs no persisten)
const pdfCache: Record<string, ArrayBuffer> = {};

export function cachePdfData(uri: string, data: ArrayBuffer) {
  pdfCache[uri] = data;
}

export function getCachedPdf(uri: string): ArrayBuffer | null {
  return pdfCache[uri] || null;
}

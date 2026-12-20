import type { ExtractedBlock, ExtractedDocument } from '../shared/contracts';

export interface PdfExtractionOptions {
  id?: string;
  sourceUrl?: string;
  fallbackTitle?: string;
}

export async function extractPdfFromBuffer(
  buffer: ArrayBuffer | Uint8Array,
  options: PdfExtractionOptions = {},
): Promise<ExtractedDocument> {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs');
  if (typeof window !== 'undefined') {
    pdf.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default;
  }
  const task = pdf.getDocument({
    data: new Uint8Array(buffer).slice(),
    isEvalSupported: false,
    useWorkerFetch: false,
  });
  try {
    const document = await task.promise;
    const { info } = await document.getMetadata();
    const title = (info as { Title?: string }).Title?.trim() || options.fallbackTitle || 'Untitled PDF';
    const blocks: ExtractedBlock[] = [];
    for (let page = 1; page <= document.numPages; page++) {
      const sheet = await document.getPage(page);
      const content = await sheet.getTextContent();
      // PDF.js can split a single word across font runs. Preserve its own spacing.
      const text = content.items.map(item => 'str' in item
        ? item.str + (item.hasEOL ? '\n' : '') : '').join('')
        .replace(/-\s*\n(?=[a-z])/g, '').replace(/\s+/g, ' ').trim();
      if (text) blocks.push({ kind: 'paragraph', text, page });
      sheet.cleanup();
    }
    if (!blocks.length) throw new Error('No selectable text found. Run OCR on scanned pages before importing.');
    return {
      id: options.id ?? crypto.randomUUID(), sourceType: 'pdf', title,
      sourceUrl: options.sourceUrl, text: blocks.map(b => b.text).join('\n\n'),
      blocks, createdAt: Date.now(),
    };
  } finally {
    await task.destroy();
  }
}

// Stage 1 — Parse
// Extracts plain text from PDF and DOCX files.
// unpdf and mammoth are declared as serverComponentsExternalPackages
// in next.config.ts so they resolve correctly in the Node.js runtime.

export async function parsePdf(buffer: Buffer): Promise<string> {
  // unpdf is built for Node.js / edge environments — no browser globals needed.
  const { getDocumentProxy, extractText } = await import('unpdf')
  const pdf = await getDocumentProxy(new Uint8Array(buffer))
  const { text } = await extractText(pdf, { mergePages: true })
  return text.trim()
}

export async function parseDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ buffer })
  return result.value.trim()
}

export function parseHtml(buffer: Buffer): string {
  const html = buffer.toString('utf-8')
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')  // strip style blocks
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ') // strip script blocks
    .replace(/<[^>]+>/g, ' ')                           // strip all tags
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#[0-9]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Parse a single file buffer.
 * Returns the extracted text, or an error string if extraction failed.
 */
export async function parseFile(
  buffer: Buffer,
  filename: string,
): Promise<{ text: string; error?: string }> {
  const lower = filename.toLowerCase()

  try {
    if (lower.endsWith('.pdf')) {
      const text = await parsePdf(buffer)
      if (!text) return { text: '', error: 'PDF appears to be empty or image-only' }
      return { text }
    }

    if (lower.endsWith('.docx')) {
      const text = await parseDocx(buffer)
      if (!text) return { text: '', error: 'DOCX appears to be empty' }
      return { text }
    }

    if (lower.endsWith('.html') || lower.endsWith('.htm')) {
      const text = parseHtml(buffer)
      if (!text) return { text: '', error: 'HTML file appears to be empty' }
      return { text }
    }

    return { text: '', error: `Unsupported file type — only PDF, DOCX, and HTML are accepted` }
  } catch (err) {
    return {
      text: '',
      error: err instanceof Error ? err.message : 'Parsing failed',
    }
  }
}

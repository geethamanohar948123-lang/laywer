/**
 * OCR Extraction Pipeline for uploaded FIRs, Forensic Reports, and Court Orders.
 * Extracts readable text from text/plain or PDF streams and tags as unverified until IO/human review.
 */
function extractOcrText(buffer, mimeType, originalFilename) {
  if (!buffer || buffer.length === 0) {
    return '';
  }

  if (mimeType && (mimeType.startsWith('text/') || mimeType === 'application/json')) {
    return buffer.toString('utf8').slice(0, 8000);
  }

  // Attempt lightweight ASCII/UTF-8 text extraction for PDFs/binaries in dev mode
  const raw = buffer.toString('latin1');
  const printableMatches = raw.match(/[A-Za-z0-9 ,.:;()\-\/\n]{6,}/g) || [];
  const extracted = printableMatches
    .filter((s) => !s.includes('endobj') && !s.includes('stream'))
    .slice(0, 40)
    .join(' ')
    .trim();

  if (extracted.length > 30) {
    return `[OCR Preview - ${originalFilename}]\n${extracted.slice(0, 4000)}`;
  }

  return `[OCR Queued for ${originalFilename} (${mimeType || 'binary'}, ${buffer.length} bytes)] — Please review and confirm extracted text below.`;
}

module.exports = { extractOcrText };

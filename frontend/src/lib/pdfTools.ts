import { PDFDocument } from 'pdf-lib'

export const MAX_PDF_BYTES = 25 * 1024 * 1024
const SAFE_PART_TARGET_BYTES = 23 * 1024 * 1024

export interface SplitPdfPart {
  file: File
  pageCount: number
}

/**
 * Reads the exact page count of a PDF directly in the browser.
 * Throws if the PDF is encrypted or unreadable.
 */
export async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await file.arrayBuffer()
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false })
  return doc.getPageCount()
}

/**
 * Splits a PDF file into parts that each stay safely below maxBytes (default 23 MB safe target for 25 MB limit).
 * Runs 100% client-side so large PDFs never leave the customer's device before splitting.
 */
export async function splitPdfToMaxSize(
  file: File,
  maxBytes: number = SAFE_PART_TARGET_BYTES
): Promise<SplitPdfPart[]> {
  const sourceBytes = await file.arrayBuffer()
  let sourceDoc: PDFDocument
  try {
    sourceDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: false })
  } catch {
    throw new Error(
      `Could not open "${file.name}". Password-protected or corrupted PDFs cannot be split.`
    )
  }

  const totalPages = sourceDoc.getPageCount()
  if (totalPages <= 1) {
    throw new Error(
      `"${file.name}" has only 1 page over 25 MB, so it cannot be split by pages.`
    )
  }

  const baseName = file.name.replace(/\.pdf$/i, '')
  const estimatedParts = Math.max(2, Math.ceil(file.size / maxBytes))
  let pagesPerChunk = Math.max(1, Math.ceil(totalPages / estimatedParts))

  const parts: SplitPdfPart[] = []
  let start = 0
  let partNum = 1

  while (start < totalPages) {
    let chunkSize = Math.min(pagesPerChunk, totalPages - start)
    let savedBytes: Uint8Array | null = null

    while (chunkSize >= 1) {
      const partDoc = await PDFDocument.create()
      const indices = Array.from({ length: chunkSize }, (_, i) => start + i)
      const copied = await partDoc.copyPages(sourceDoc, indices)
      for (const page of copied) {
        partDoc.addPage(page)
      }
      const bytes = await partDoc.save()
      if (bytes.byteLength <= MAX_PDF_BYTES) {
        savedBytes = bytes
        break
      }
      if (chunkSize === 1) {
        throw new Error(
          `Page ${start + 1} of "${file.name}" is larger than 25 MB by itself and cannot be split further.`
        )
      }
      chunkSize = Math.max(1, Math.floor(chunkSize / 2))
      pagesPerChunk = chunkSize
    }

    if (!savedBytes) {
      throw new Error(`Failed to split "${file.name}".`)
    }

    const partName = `${baseName}_part${partNum}.pdf`
    const buffer = savedBytes.buffer.slice(
      savedBytes.byteOffset,
      savedBytes.byteOffset + savedBytes.byteLength
    ) as ArrayBuffer
    const partFile = new File([buffer], partName, { type: 'application/pdf' })
    parts.push({ file: partFile, pageCount: chunkSize })

    start += chunkSize
    partNum += 1
  }

  return parts
}

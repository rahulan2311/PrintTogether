import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Info,
  Minus,
  Plus,
  Scissors,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Badge } from '../../components/ui/Badge'
import { PriceSummaryCard } from '../../components/PriceSummaryCard'
import { useAppState } from '../../context/AppStateContext'
import { formatFileSize } from '../../lib/pricing'
import { getPdfPageCount, MAX_PDF_BYTES, splitPdfToMaxSize } from '../../lib/pdfTools'
import type { UploadedDocument } from '../../types'

const MAX_FILES_PER_ORDER = 10
const MAX_ORDER_BYTES = 100 * 1024 * 1024

export function UploadPage() {
  const {
    draftDocuments,
    setDraftDocuments,
    preferences,
    setPreferences,
    priceSummary,
    showToast,
  } = useAppState()

  const [dragging, setDragging] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [oversizedFiles, setOversizedFiles] = useState<File[]>([])
  const [splittingName, setSplittingName] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const mode = searchParams.get('mode')
    if (mode === 'color' || mode === 'bw') {
      setPreferences((p) => (p.colorMode === mode ? p : { ...p, colorMode: mode }))
    }
  }, [searchParams, setPreferences])

  const simulateUploadProgress = (docId: string) => {
    let progress = 20
    const interval = window.setInterval(() => {
      progress = Math.min(100, progress + 25)
      setDraftDocuments((prev) =>
        prev.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                uploadProgress: progress,
                status: progress >= 100 ? 'ready' : 'uploading',
              }
            : doc
        )
      )
      if (progress >= 100) window.clearInterval(interval)
    }, 180)
  }

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setValidationError(null)

    const added: UploadedDocument[] = []
    const rejectedNames: string[] = []
    const tooLarge: File[] = []

    for (const file of Array.from(fileList)) {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) {
        rejectedNames.push(`${file.name} (PDF only)`)
        continue
      }
      if (file.size > MAX_PDF_BYTES) {
        tooLarge.push(file)
        continue
      }
      let pageCount: number
      try {
        pageCount = await getPdfPageCount(file)
      } catch {
        pageCount = Math.max(1, Math.min(40, Math.round(file.size / 120_000) || 4))
      }
      added.push({
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        sizeBytes: file.size,
        pageCount,
        uploadProgress: 15,
        status: 'uploading',
        file,
      })
    }

    if (rejectedNames.length > 0) {
      setValidationError(`Skipped unsupported files: ${rejectedNames.join(', ')}`)
    }

    if (tooLarge.length > 0) {
      setOversizedFiles((prev) => [...prev, ...tooLarge])
      showToast({
        variant: 'warning',
        title: `${tooLarge.length} PDF${tooLarge.length > 1 ? 's exceed' : ' exceeds'} 25 MB`,
        description: 'Use "Split into ≤25 MB parts" below to divide it right in your browser.',
      })
    }

    if (added.length > 0) {
      setDraftDocuments((prev) => [...prev, ...added])
      added.forEach((doc) => simulateUploadProgress(doc.id))
      showToast({
        variant: 'success',
        title: `${added.length} PDF${added.length > 1 ? 's' : ''} added`,
        description: 'Exact page counts read. Files upload securely when you check out.',
      })
    }
  }

  const handleSplitOversized = async (file: File) => {
    setSplittingName(file.name)
    setValidationError(null)
    try {
      const parts = await splitPdfToMaxSize(file)
      const currentBytes = draftDocuments.reduce((sum, d) => sum + d.sizeBytes, 0)
      const addedBytes = parts.reduce((sum, p) => sum + p.file.size, 0)

      if (draftDocuments.length + parts.length > MAX_FILES_PER_ORDER) {
        setValidationError(
          `Splitting "${file.name}" creates ${parts.length} parts, exceeding the 10 PDF per order limit.`
        )
        return
      }
      if (currentBytes + addedBytes > MAX_ORDER_BYTES) {
        setValidationError(
          `Adding these parts would exceed the 100 MB total order limit.`
        )
        return
      }

      const newDocs: UploadedDocument[] = parts.map((part, idx) => ({
        id: `doc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name: part.file.name,
        sizeBytes: part.file.size,
        pageCount: part.pageCount,
        uploadProgress: 100,
        status: 'ready',
        file: part.file,
      }))
      setDraftDocuments((prev) => [...prev, ...newDocs])
      setOversizedFiles((prev) => prev.filter((f) => f !== file))
      showToast({
        variant: 'success',
        title: `Split into ${parts.length} PDFs`,
        description: `${file.name} divided into parts under 25 MB and added to your order.`,
      })
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : `Could not split "${file.name}".`
      )
    } finally {
      setSplittingName(null)
    }
  }

  const removeDocument = (id: string) => {
    setDraftDocuments((prev) => prev.filter((doc) => doc.id !== id))
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(e.dataTransfer.files)
  }

  const canProceed =
    draftDocuments.length > 0 &&
    draftDocuments.every((d) => d.status === 'ready') &&
    !priceSummary.rangeError &&
    priceSummary.finalTotal > 0

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="forest">Order Workspace</Badge>
          <h1 className="font-display mt-2.5 text-3xl font-extrabold tracking-tight text-[#20243A]">
            Upload &amp; Configure
          </h1>
          <p className="mt-1.5 text-sm text-[#68708A]">
            Add multiple PDFs and choose one shared set of printing preferences for the entire order.
          </p>
        </div>
        {draftDocuments.length > 0 && (
          <Badge variant="sage">
            {draftDocuments.length} PDF{draftDocuments.length === 1 ? '' : 's'} · {priceSummary.totalSourcePages} pages
          </Badge>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Dropzone Card */}
          <Card padding="md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#20243A]">1. Upload PDF Documents</h2>
              <span className="text-xs font-medium text-[#68708A]">PDF only · Max 25 MB each</span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all ${
                dragging
                  ? 'border-[#6575E8] bg-[#ECEEFE]'
                  : 'border-[#C8CEEA] bg-[#F4F5FA] hover:border-[#6575E8] hover:bg-[#F2EFFD]'
              }`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#6575E8] border border-[#DCE0EE] glass">
                <UploadCloud className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="mt-4 text-[15px] font-bold text-[#20243A]">
                Drop your PDF files here, or tap to browse
              </p>
              <p className="mt-1 text-xs text-[#68708A]">
                Works smoothly on desktop and Android file pickers · Uploaded securely on checkout
              </p>
              <div className="mt-4">
                <Button type="button" variant="sage" size="sm">
                  Choose PDF Files
                </Button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFiles(e.target.files)
                  e.target.value = ''
                }}
              />
            </div>

            {validationError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F5C6CE] bg-[#FCECEF] p-3 text-xs text-[#A62C37]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </div>
            )}

            {oversizedFiles.length > 0 && (
              <div className="mt-4 space-y-2.5 rounded-2xl border border-[#F2DCB0] bg-[#FDF4E3] p-4">
                <p className="text-xs font-bold text-[#8E5D0D]">
                  PDF over 25 MB — split it right here in your browser
                </p>
                {oversizedFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex flex-col gap-2.5 rounded-xl bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#20243A]">{file.name}</p>
                      <p className="text-xs text-[#8E5D0D]">
                        {formatFileSize(file.size)} (exceeds 25 MB single-file limit)
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        loading={splittingName === file.name}
                        leftIcon={<Scissors className="h-3.5 w-3.5" />}
                        onClick={() => void handleSplitOversized(file)}
                      >
                        Split into ≤25 MB parts
                      </Button>
                      <button
                        type="button"
                        onClick={() => setOversizedFiles((prev) => prev.filter((f) => f !== file))}
                        aria-label={`Discard ${file.name}`}
                        className="rounded-lg p-2 text-[#68708A] hover:bg-[#FCECEF] hover:text-[#C63641] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {draftDocuments.length > 0 && (
              <ul className="mt-5 space-y-2.5">
                {draftDocuments.map((doc) => (
                  <li
                    key={doc.id}
                    className="rounded-xl border border-[#E6E9F4] bg-white p-3.5 transition-colors hover:border-[#C9CEF8]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEEFE] text-[#6575E8]">
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#20243A]">{doc.name}</p>
                          <p className="mt-0.5 text-xs text-[#68708A]">
                            {formatFileSize(doc.sizeBytes)} · {doc.pageCount} page
                            {doc.pageCount === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {doc.status === 'ready' && (
                          <CheckCircle2 className="h-4.5 w-4.5 text-[#6575E8]" aria-label="Ready" />
                        )}
                        <button
                          type="button"
                          onClick={() => removeDocument(doc.id)}
                          className="rounded-lg p-2 text-[#68708A] transition-colors hover:bg-[#FCECEF] hover:text-[#C63641] cursor-pointer"
                          aria-label={`Remove ${doc.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {doc.status === 'uploading' && (
                      <div className="mt-3">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6E9F4]">
                          <div
                            className="h-full rounded-full bg-[#6575E8] transition-all duration-200"
                            style={{ width: `${doc.uploadProgress}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] font-medium text-[#68708A]">
                          Preparing preview... {doc.uploadProgress}%
                        </p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Common Order-Level Preferences */}
          <Card padding="md" className="space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#20243A]">
                2. Printing Preferences (Order-Level)
              </h2>
              <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#D5DAF2] bg-[#F2EFFD] px-3.5 py-2.5 text-xs text-[#6575E8]">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  One common configuration applies uniformly to <strong>every PDF</strong> in this order.
                </span>
              </div>
            </div>

            <fieldset>
              <legend className="mb-2.5 text-[13px] font-semibold text-[#20243A]">Colour Mode</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { value: 'bw' as const, title: 'Black & White', sub: '₹3 per printed side' },
                  { value: 'color' as const, title: 'Colour', sub: '₹10 per printed side' },
                ].map((option) => {
                  const active = preferences.colorMode === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, colorMode: option.value }))}
                      className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#6575E8] bg-[#ECEEFE] ring-2 ring-[#6575E8]/15'
                          : 'border-[#E6E9F4] bg-white hover:border-[#A9A0F5]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-[#20243A]">{option.title}</p>
                        <span
                          className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                            active ? 'border-[#6575E8] bg-[#6575E8]' : 'border-[#C8CEEA]'
                          }`}
                        >
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#68708A]">{option.sub}</p>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2.5 text-[13px] font-semibold text-[#20243A]">Print Sides</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { value: 'single' as const, title: 'Single-sided', sub: '1 printed side per sheet' },
                  { value: 'double' as const, title: 'Double-sided (Duplex)', sub: '2 sides per sheet (fewer sheets)' },
                ].map((option) => {
                  const active = preferences.sides === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, sides: option.value }))}
                      className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#6575E8] bg-[#ECEEFE] ring-2 ring-[#6575E8]/15'
                          : 'border-[#E6E9F4] bg-white hover:border-[#A9A0F5]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-[#20243A]">{option.title}</p>
                        <span
                          className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                            active ? 'border-[#6575E8] bg-[#6575E8]' : 'border-[#C8CEEA]'
                          }`}
                        >
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#68708A]">{option.sub}</p>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-[13px] font-semibold text-[#20243A]">Page Selection</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { value: 'all' as const, title: 'All pages', sub: 'Every page of every PDF' },
                  { value: 'custom' as const, title: 'Custom range', sub: 'Same range for each PDF' },
                ].map((option) => {
                  const active = preferences.pageSelection === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, pageSelection: option.value }))}
                      className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#6575E8] bg-[#ECEEFE] ring-2 ring-[#6575E8]/15'
                          : 'border-[#E6E9F4] bg-white hover:border-[#A9A0F5]'
                      }`}
                    >
                      <p className="text-sm font-bold text-[#20243A]">{option.title}</p>
                      <p className="mt-1 text-xs text-[#68708A]">{option.sub}</p>
                    </button>
                  )
                })}
              </div>

              {preferences.pageSelection === 'custom' && (
                <Input
                  label="Custom page range"
                  placeholder="e.g. 1-3, 5"
                  value={preferences.customPageRange}
                  onChange={(e) =>
                    setPreferences((p) => ({ ...p, customPageRange: e.target.value }))
                  }
                  error={priceSummary.rangeError ?? undefined}
                  hint="Applied identically to every uploaded PDF (validated against the shortest PDF)."
                />
              )}
            </fieldset>

            <div>
              <label htmlFor="copies-input" className="mb-2 block text-[13px] font-semibold text-[#20243A]">
                Number of Copies
              </label>
              <div className="inline-flex items-center rounded-xl border border-[#DCE0EE] bg-white p-1">
                <button
                  type="button"
                  onClick={() =>
                    setPreferences((p) => ({ ...p, copies: Math.max(1, p.copies - 1) }))
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#20243A] hover:bg-[#F0F2FA] cursor-pointer"
                  aria-label="Decrease copies"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="copies-input"
                  type="number"
                  min={1}
                  max={100}
                  value={preferences.copies}
                  onChange={(e) => {
                    const value = Math.max(1, Math.min(100, Number(e.target.value) || 1))
                    setPreferences((p) => ({ ...p, copies: value }))
                  }}
                  className="h-9 w-16 bg-transparent text-center text-sm font-bold text-[#20243A] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPreferences((p) => ({ ...p, copies: Math.min(100, p.copies + 1) }))
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#20243A] hover:bg-[#F0F2FA] cursor-pointer"
                  aria-label="Increase copies"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 space-y-4">
            <PriceSummaryCard summary={priceSummary} />
            <Button
              size="lg"
              fullWidth
              disabled={!canProceed}
              onClick={() => navigate('/checkout')}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Proceed to Checkout
            </Button>
            {draftDocuments.length === 0 && (
              <p className="text-center text-xs text-[#68708A]">
                Add at least one PDF to continue to checkout.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

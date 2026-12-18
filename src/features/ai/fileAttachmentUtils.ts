import type { AiAttachment } from '@/services/aiService'

const MAX_FILE_BYTES = 2.5 * 1024 * 1024 // 2.5 MB per file (safe for serverless body limits)
const MAX_FILES = 5

const TEXT_EXTENSIONS = new Set([
  'txt', 'csv', 'tsv', 'json', 'md', 'markdown', 'log', 'xml', 'yaml', 'yml',
  'html', 'htm', 'css', 'js', 'ts', 'tsx', 'jsx', 'sql', 'env',
])

function isTextFile(file: File): boolean {
  if (file.type.startsWith('text/')) return true
  if (file.type === 'application/json' || file.type === 'application/xml') return true
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return TEXT_EXTENSIONS.has(ext)
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result ?? '')
      const commaIdx = result.indexOf(',')
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result)
    }
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export async function processSelectedFiles(
  fileList: FileList | File[],
  existingCount = 0,
): Promise<{ attachments: AiAttachment[]; errors: string[] }> {
  const files = Array.from(fileList)
  const remaining = Math.max(0, MAX_FILES - existingCount)
  const errors: string[] = []
  const attachments: AiAttachment[] = []

  if (files.length > remaining) {
    errors.push(`You can attach up to ${MAX_FILES} files per message.`)
  }

  for (const file of files.slice(0, remaining)) {
    if (file.size > MAX_FILE_BYTES) {
      errors.push(`"${file.name}" exceeds the 2.5 MB limit.`)
      continue
    }

    const mimeType = file.type || 'application/octet-stream'
    const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

    try {
      if (isTextFile(file)) {
        const textContent = await file.text()
        attachments.push({
          id,
          name: file.name,
          mimeType,
          size: file.size,
          textContent: textContent.slice(0, 30000),
        })
      } else {
        const dataBase64 = await readFileAsBase64(file)
        const previewUrl = mimeType.startsWith('image/')
          ? `data:${mimeType};base64,${dataBase64}`
          : undefined
        attachments.push({
          id,
          name: file.name,
          mimeType,
          size: file.size,
          previewUrl,
          dataBase64,
        })
      }
    } catch {
      errors.push(`Could not read "${file.name}".`)
    }
  }

  return { attachments, errors }
}

import fs from 'node:fs'
import path from 'node:path'

export interface PreviewPost {
  id: number
  title: string
  slug: string
  excerpt: string
  content: string
  coverImage: string | null
  category: string
  tags: string
  published: boolean
  createdAt: string
  updatedAt: string
}

let cachedPosts: PreviewPost[] | null = null

function stripQuotes(v: string): string {
  const s = v.trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1)
  }
  return s
}

function parseMarkdownPost(raw: string, fallbackSlug: string, index: number): PreviewPost {
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  const meta: Record<string, string> = {}
  const tags: string[] = []
  let body = raw

  if (fmMatch) {
    const fmLines = fmMatch[1].split(/\r?\n/)
    body = fmMatch[2].trim()
    let inTags = false
    for (const line of fmLines) {
      if (inTags && /^\s*-\s+(.+)$/.test(line)) {
        tags.push(stripQuotes(line.replace(/^\s*-\s+/, '')))
        continue
      }
      inTags = false
      const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/)
      if (!m) continue
      const key = m[1]
      const val = m[2].trim()
      if (key === 'tags' && !val) {
        inTags = true
      } else {
        meta[key] = stripQuotes(val)
      }
    }
  }

  const createdRaw = meta.createdAt || meta.date || '2026-01-01 00:00:00'
  const isoDate = createdRaw.includes('T') ? createdRaw : createdRaw.replace(' ', 'T')

  return {
    id: Number(meta.postId) || index + 1,
    title: meta.title || fallbackSlug,
    slug: meta.slug || fallbackSlug,
    excerpt: meta.excerpt || '',
    content: body,
    coverImage: meta.coverImage || null,
    category: meta.category || '研究',
    tags: tags.join(','),
    published: meta.published !== 'false',
    createdAt: new Date(isoDate).toISOString(),
    updatedAt: new Date((meta.updatedAt || createdRaw).replace(' ', 'T')).toISOString()
  }
}

export function isContentPreviewEnabled(): boolean {
  return process.env.PREVIEW_FROM_CONTENT === '1'
}

export function loadPreviewPosts(): PreviewPost[] {
  if (cachedPosts) return cachedPosts
  const dir = path.resolve(process.cwd(), 'content/posts')
  if (!fs.existsSync(dir)) return []
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'))
  const posts = files
    .map((file, idx) => {
      const raw = fs.readFileSync(path.join(dir, file), 'utf-8')
      return parseMarkdownPost(raw, file.replace(/\.md$/, ''), idx)
    })
    .filter((p) => p.published)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
  cachedPosts = posts
  return posts
}

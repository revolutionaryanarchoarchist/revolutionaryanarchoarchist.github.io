import { CompiledPost, compileLatexMarkdown } from './latexMarkdown';
export type { CompiledPost } from './latexMarkdown';

export interface BlogPostEntry extends CompiledPost {
  isLocalDraft?: boolean;
  sourceFilePath?: string;
}

const LOCAL_POSTS_KEY = 'principia-local-posts-v1';

const rawModules = import.meta.glob('../posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function filenameToSlug(filepath: string): string {
  const base = filepath.split('/').pop() || 'post';
  return base.replace(/\.md$/, '').replace(/^\d+-/, '');
}

let cachedStaticPosts: BlogPostEntry[] | null = null;

export function getStaticPosts(): BlogPostEntry[] {
  if (cachedStaticPosts) return cachedStaticPosts;

  cachedStaticPosts = Object.entries(rawModules).map(([path, raw]) => {
    const filename = path.split('/').pop() || '';
    const slug = filenameToSlug(path);
    return {
      ...compileLatexMarkdown(raw, slug),
      isLocalDraft: false,
      sourceFilePath: filename ? `src/posts/${filename}` : undefined,
    };
  });

  return cachedStaticPosts;
}

interface StoredLocalPost {
  slug: string;
  rawSource: string;
}

function readLocalPostRecords(): StoredLocalPost[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_POSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredLocalPost =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.slug === 'string' &&
        typeof item.rawSource === 'string'
    );
  } catch {
    return [];
  }
}

export function getLocalPosts(): BlogPostEntry[] {
  return readLocalPostRecords().map((item) => ({
    ...compileLatexMarkdown(item.rawSource, item.slug),
    isLocalDraft: true,
  }));
}

export function saveLocalPost(slug: string, rawSource: string): string {
  const cleanSlug =
    slug
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || `article-${Date.now()}`;

  const existing = readLocalPostRecords().filter((p) => p.slug !== cleanSlug);
  existing.unshift({ slug: cleanSlug, rawSource });
  window.localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(existing));
  return cleanSlug;
}

export function deleteLocalPost(slug: string): void {
  const next = readLocalPostRecords().filter((p) => p.slug !== slug);
  window.localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(next));
}

export function getAllPosts(): BlogPostEntry[] {
  const bySlug = new Map<string, BlogPostEntry>();
  for (const post of getStaticPosts()) {
    bySlug.set(post.meta.slug, post);
  }
  for (const local of getLocalPosts()) {
    bySlug.set(local.meta.slug, local);
  }

  return Array.from(bySlug.values()).sort((a, b) => b.meta.date.localeCompare(a.meta.date));
}

export function getPostBySlug(slug: string): BlogPostEntry | undefined {
  return getAllPosts().find((p) => p.meta.slug === slug);
}

export function getAllTopics(posts: BlogPostEntry[] = getAllPosts()): string[] {
  const set = new Set<string>();
  for (const post of posts) {
    const t = post.meta.topic?.trim();
    if (t) set.add(t);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function formatAcademicDate(isoDate: string, lang?: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const date = new Date(Date.UTC(y, m - 1, d));
  const locale = lang?.startsWith('fa') ? 'fa-IR' : 'en-US';
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

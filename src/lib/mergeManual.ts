export type Article = {
  id: number;
  title: string;
  slug: string;
  date: string;
  excerpt: string;
  content: string;
  featured_image: string | null;
  featured_image_local?: string | null;
  source?: string;
};

export type ManualStatus = 'draft' | 'published' | 'hidden';

export type ManualArticle = Article & {
  status?: ManualStatus | string;
};

export type ManualFile = {
  articles?: ManualArticle[];
};

function pickArticle(a: ManualArticle): Article {
  return {
    id: Number(a.id) || 0,
    title: String(a.title || ''),
    slug: String(a.slug || ''),
    date: String(a.date || ''),
    excerpt: String(a.excerpt || ''),
    content: String(a.content || ''),
    featured_image: a.featured_image ?? null,
    featured_image_local: a.featured_image_local ?? null,
    source: a.source || 'manual',
  };
}

/**
 * Læg admin-overlægget oven på export.json efter slug.
 * Aldrig slette artikler fra export. Kladder og skjulte overlæg
 * kommer ikke på sitet; den eksisterende export-artikel bliver.
 */
export function mergeManualArticles(
  exported: Article[],
  manual: ManualArticle[] | undefined | null
): Article[] {
  const bySlug = new Map<string, Article>();
  for (const a of exported || []) {
    const slug = String(a?.slug || '').trim();
    if (!slug) continue;
    bySlug.set(slug, a);
  }
  const exportCount = bySlug.size;

  for (const raw of manual || []) {
    const slug = String(raw?.slug || '').trim();
    if (!slug) continue;
    const status = String(raw.status || 'published');
    if (status === 'draft' || status === 'hidden') continue;
    const next = pickArticle(raw);
    if (!next.title) continue;
    const existing = bySlug.get(slug);
    if (existing) {
      bySlug.set(slug, {
        ...existing,
        ...next,
        id: existing.id,
        slug: existing.slug,
      });
    } else {
      if (!next.id) next.id = 0;
      bySlug.set(slug, next);
    }
  }

  if (bySlug.size < exportCount) {
    throw new Error(
      `mergeManualArticles ville sænke antal artikler fra ${exportCount} til ${bySlug.size}`
    );
  }
  return [...bySlug.values()];
}

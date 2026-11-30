import { mergeManualArticles, type ManualArticle } from '../src/lib/mergeManual.ts';

function art(partial: Partial<ManualArticle> & { slug: string; title: string }): ManualArticle {
  return {
    id: partial.id ?? 1,
    title: partial.title,
    slug: partial.slug,
    date: partial.date || '2026-01-01 12:00:00',
    excerpt: partial.excerpt || '',
    content: partial.content || '<p>x</p>',
    featured_image: partial.featured_image ?? null,
    featured_image_local: partial.featured_image_local ?? null,
    source: partial.source,
    status: partial.status,
  };
}

let failed = 0;
function check(name: string, cond: boolean, detail = '') {
  if (!cond) {
    failed += 1;
    console.error('FAIL', name, detail);
  } else {
    console.log('ok', name);
  }
}

const exported = [
  art({ id: 1, slug: 'en', title: 'En', featured_image_local: '/media/featured/en.jpg' }),
  art({ id: 2, slug: 'to', title: 'To' }),
];

const merged = mergeManualArticles(exported, [
  art({
    id: 99,
    slug: 'en',
    title: 'En rettet',
    featured_image_local: '/media/featured/en-ny.jpg',
    content: '<p>ny</p>',
    status: 'published',
  }),
  art({ id: 3, slug: 'tre', title: 'Tre nye', status: 'published' }),
  art({ id: 4, slug: 'kladde', title: 'Kladde', status: 'draft' }),
  art({ id: 2, slug: 'to', title: 'Må ikke skjules væk', status: 'hidden' }),
]);

check('bevarer antal + ny', merged.length === 3);
check(
  'overlay vinder på slug',
  merged.find((a) => a.slug === 'en')?.title === 'En rettet' &&
    merged.find((a) => a.slug === 'en')?.featured_image_local === '/media/featured/en-ny.jpg'
);
check('bevarer id fra export', merged.find((a) => a.slug === 'en')?.id === 1);
check('tilføjer ny published', merged.some((a) => a.slug === 'tre'));
check('kladder kommer ikke med', !merged.some((a) => a.slug === 'kladde'));
check('hidden sletter ikke export', merged.find((a) => a.slug === 'to')?.title === 'To');

const empty = mergeManualArticles(exported, []);
check('tom manual bevarer alt', empty.length === 2);

if (failed) {
  console.error(failed, 'fejl');
  process.exit(1);
}
console.log('alle test ok');

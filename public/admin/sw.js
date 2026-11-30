/* FM Admin
 * Cache kun admin-skallen. Aldrig GitHub-API, raw.githubusercontent.com
 * eller svar med Authorization. Aldrig nøgler.
 */
const VERSION = 'fm-admin-1';
const SHELL = `fm-admin-shell-${VERSION}`;
const SCOPE = '/folketsmedie/admin/';

const PRECACHE = [
  `${SCOPE}`,
  `${SCOPE}index.html`,
  `${SCOPE}admin.css`,
  `${SCOPE}app.js`,
  `${SCOPE}github.js`,
  `${SCOPE}ai.js`,
  `${SCOPE}manifest.webmanifest`,
  `${SCOPE}icons/icon-192.png`,
  `${SCOPE}icons/icon-512.png`,
  `${SCOPE}icons/apple-touch-icon.png`,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) =>
        Promise.all(
          PRECACHE.map((url) => cache.add(url).catch(() => undefined)),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== SHELL).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

function isShell(url) {
  if (url.origin !== self.location.origin) return false;
  if (!url.pathname.startsWith(SCOPE)) return false;
  const path = url.pathname;
  return (
    path === SCOPE ||
    path === `${SCOPE}index.html` ||
    path.endsWith('/admin.css') ||
    path.endsWith('/app.js') ||
    path.endsWith('/github.js') ||
    path.endsWith('/ai.js') ||
    path.endsWith('/manifest.webmanifest') ||
    path.includes('/admin/icons/')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Aldrig røre fremmede kilder eller GitHub.
  if (url.origin !== self.location.origin) return;
  if (/github/i.test(url.hostname)) return;
  if (!url.pathname.startsWith(SCOPE)) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (!isShell(url)) return;

  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((cache) => cache.put(request, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (url.pathname === SCOPE || url.pathname === `${SCOPE}index.html`) {
          return caches.match(`${SCOPE}index.html`);
        }
        return Response.error();
      }),
  );
});

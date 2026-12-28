/*
 * Virtual Anatomy Lab — Service Worker (Phase 5B-24C)
 *
 * Strictly versioned, isolated Cache Storage architecture:
 *   1. val-app-shell-v1       — Essential app shell & Vite hashed /assets/* bundles
 *   2. val-anatomy-assets-v1  — On-demand 3D GLB models (/models/*.glb)
 *   3. val-anatomy-data-v1    — On-demand anatomy JSON datasets (/data/*.json)
 *   4. val-anatomy-draco-v1   — On-demand Draco WASM/JS decoders (/draco/*)
 *
 * Security & Privacy Invariants:
 *   - NEVER caches non-GET requests.
 *   - NEVER caches cross-origin requests (e.g. local/cloud Supabase APIs).
 *   - NEVER caches requests carrying Authorization or apikey headers.
 *   - NEVER caches /auth/v1/*, /rest/v1/*, /storage/v1/*, /realtime/v1/*, /functions/v1/*.
 *   - NEVER returns HTML index.html for missing static assets (/models/*, /data/*, /draco/*, /assets/*).
 *   - NEVER touches IndexedDB student progress during cache cleanup or quota errors.
 *   - NEVER calls self.skipWaiting() blindly on install; waits for explicit VAL_APPLY_UPDATE message.
 */

const SW_VERSION = 'v1';

const APP_SHELL_CACHE = `val-app-shell-${SW_VERSION}`;
const ANATOMY_ASSETS_CACHE = `val-anatomy-assets-${SW_VERSION}`;
const ANATOMY_DATA_CACHE = `val-anatomy-data-${SW_VERSION}`;
const ANATOMY_DRACO_CACHE = `val-anatomy-draco-${SW_VERSION}`;

const ACTIVE_CACHES = new Set([
  APP_SHELL_CACHE,
  ANATOMY_ASSETS_CACHE,
  ANATOMY_DATA_CACHE,
  ANATOMY_DRACO_CACHE,
]);

const OWNED_CACHE_PATTERN = /^val-(app-shell|anatomy-assets|anatomy-data|anatomy-draco)-v\d+$/;
const PRIVATE_PATH_PATTERN = /^\/(auth|rest|storage|realtime|functions)\/v1(\/|$)/;

const ESSENTIAL_APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png',
];

function isPrivateOrNonCacheable(request, url) {
  if (request.method !== 'GET') return true;
  if (url.origin !== self.location.origin) return true;
  if (url.pathname === '/sw.js') return true;
  if (PRIVATE_PATH_PATTERN.test(url.pathname)) return true;
  if (request.headers.has('authorization') || request.headers.has('apikey')) return true;
  return false;
}

function isValidStaticResponse(response, requireJson = false) {
  if (!response || !response.ok || response.status !== 200) return false;
  if (response.type !== 'basic') return false;
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) return false;
  if (requireJson && !contentType.includes('application/json')) return false;
  return true;
}

async function safeCachePut(cacheName, request, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  } catch (err) {
    // Gracefully absorb QuotaExceededError or transient Cache Storage write failures
    // without breaking the response or touching IndexedDB.
    if (err && err.name === 'QuotaExceededError') {
      return;
    }
  }
}

function buildOfflineAssetErrorResponse(pathname) {
  return new Response(
    JSON.stringify({
      error: 'offline_asset_unavailable',
      message: 'Requested anatomical resource is not cached for offline use.',
      path: pathname,
    }),
    {
      status: 503,
      statusText: 'Service Unavailable',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-VAL-Offline-Miss': '1',
      },
    }
  );
}

function buildMissingStaticErrorResponse(pathname) {
  return new Response(
    JSON.stringify({
      error: 'static_asset_not_found',
      message: 'Requested static anatomical resource was not found.',
      path: pathname,
    }),
    {
      status: 404,
      statusText: 'Not Found',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}

async function matchIfCacheExists(cacheName, request) {
  const exists = await caches.has(cacheName);
  if (!exists) return undefined;
  const cache = await caches.open(cacheName);
  return cache.match(request, { ignoreVary: true });
}

async function cacheFirstStatic(request, cacheName, pathname, requireJson = false) {
  const cached = await matchIfCacheExists(cacheName, request);
  if (cached) {
    return cached;
  }

  try {
    const networkResponse = await fetch(request);
    const contentType = (networkResponse.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      return buildMissingStaticErrorResponse(pathname);
    }
    if (isValidStaticResponse(networkResponse, requireJson)) {
      await safeCachePut(cacheName, request, networkResponse);
    }
    return networkResponse;
  } catch {
    return buildOfflineAssetErrorResponse(pathname);
  }
}

async function staleWhileRevalidateJson(request, cacheName, pathname) {
  const cached = await matchIfCacheExists(cacheName, request);

  const networkPromise = fetch(request)
    .then(async (networkResponse) => {
      const contentType = (networkResponse.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        return buildMissingStaticErrorResponse(pathname);
      }
      if (isValidStaticResponse(networkResponse, true)) {
        await safeCachePut(cacheName, request, networkResponse);
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }
  return buildOfflineAssetErrorResponse(pathname);
}

async function networkFirstNavigation(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok && networkResponse.status === 200 && networkResponse.type === 'basic') {
      const contentType = (networkResponse.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        await safeCachePut(APP_SHELL_CACHE, '/index.html', networkResponse);
      }
    }
    return networkResponse;
  } catch {
    const cache = await caches.open(APP_SHELL_CACHE);
    const cachedIndex = (await cache.match('/index.html')) || (await cache.match('/'));
    if (cachedIndex) {
      return cachedIndex;
    }
    return new Response(
      '<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Virtual Anatomy Lab — Offline</title></head><body style="background:#020617;color:#e2e8f0;font-family:sans-serif;padding:2rem;"><h1>Virtual Anatomy Lab is Offline</h1><p>The application shell has not been cached yet. Please reconnect once to cache the app shell.</p></body></html>',
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }
    );
  }
}

self.addEventListener('install', (event) => {
  // Precache ONLY the essential app shell — never precache all 3D models or large datasets.
  // Do NOT call self.skipWaiting() automatically; wait for explicit user confirmation.
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => cache.addAll(ESSENTIAL_APP_SHELL_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map((name) => {
          // Delete ONLY obsolete Virtual Anatomy Lab versioned caches.
          // Unrelated browser/application caches are strictly preserved.
          if (OWNED_CACHE_PATTERN.test(name) && !ACTIVE_CACHES.has(name)) {
            return caches.delete(name);
          }
          return Promise.resolve(false);
        })
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;
  if (event.data.type === 'VAL_APPLY_UPDATE') {
    self.skipWaiting();
  }
});

// Phase 5B-24E: Background Sync trigger (notifies active app clients; auth tokens remain strictly outside SW)
self.addEventListener('sync', (event) => {
  if (event.tag !== 'val-sync-outbox') return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: false }).then((clients) => {
      for (const client of clients) {
        client.postMessage({ type: 'VAL_BACKGROUND_SYNC_TRIGGER' });
      }
    })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Strict Network-Only exclusion for private, cross-origin, non-GET, and Supabase API requests
  if (isPrivateOrNonCacheable(request, url)) {
    return;
  }

  const pathname = url.pathname;

  // 1. Navigation requests & direct app-shell HTML -> Network-First with /index.html offline fallback
  if (request.mode === 'navigate' || pathname === '/' || pathname === '/index.html') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  // 2. 3D Anatomy GLB Models -> On-demand Cache-First (never returns HTML on miss)
  if (pathname.startsWith('/models/') && pathname.endsWith('.glb')) {
    event.respondWith(cacheFirstStatic(request, ANATOMY_ASSETS_CACHE, pathname, false));
    return;
  }

  // 3. Draco WASM/JS Decoders -> On-demand Cache-First (never returns HTML on miss)
  if (pathname.startsWith('/draco/')) {
    event.respondWith(cacheFirstStatic(request, ANATOMY_DRACO_CACHE, pathname, false));
    return;
  }

  // 4. Anatomy JSON Datasets -> On-demand Stale-While-Revalidate (valid JSON only)
  if (pathname.startsWith('/data/') && pathname.endsWith('.json')) {
    event.respondWith(staleWhileRevalidateJson(request, ANATOMY_DATA_CACHE, pathname));
    return;
  }

  // 5. Vite Hashed Bundles, Icons, Manifest -> Cache-First in App Shell cache
  if (
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/icons/') ||
    pathname === '/manifest.webmanifest'
  ) {
    event.respondWith(cacheFirstStatic(request, APP_SHELL_CACHE, pathname, false));
    return;
  }
});

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const FALLBACK_VERSION = process.env.NODE_ENV === 'development' ? 'dev' : Date.now().toString();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const isOffline = searchParams.get('offline') === 'true';
  const version = process.env.RAILWAY_GIT_COMMIT_SHA || FALLBACK_VERSION;
  const isMswEnabled = process.env.NEXT_PUBLIC_MOCK_API === 'true';

  const script = `// BUILD_VERSION: ${version}
${isMswEnabled ? "importScripts('/mockServiceWorker.js');" : ''}

const CACHE_NAME = "tv-pwa-cache-${version}";

self.addEventListener("install", () => {
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches.keys().then((cacheNames) => {
			return Promise.all(
				cacheNames.map((cache) => {
					if (!isOffline || (cache !== CACHE_NAME && cache.startsWith("tv-pwa-cache-"))) {
						return caches.delete(cache);
					}
				})
			);
		}).then(() => clients.claim())
	);
});

self.addEventListener("fetch", (event) => {
	if (!isOffline) return;
	const requestUrl = new URL(event.request.url);

	// Excluir MSW y API
	if (requestUrl.pathname.startsWith('/api/') || requestUrl.pathname.includes('mockServiceWorker')) {
		return;
	}

	// Stale-While-Revalidate para estáticos y assets
	if (requestUrl.pathname.startsWith('/_next/static/') || requestUrl.pathname.includes('/icon-')) {
		event.respondWith(
			caches.match(event.request).then((cachedResponse) => {
				const fetchPromise = fetch(event.request).then((networkResponse) => {
					caches.open(CACHE_NAME).then((cache) => {
						cache.put(event.request, networkResponse.clone());
					});
					return networkResponse;
				}).catch(() => {});
				
				return cachedResponse || fetchPromise;
			})
		);
		return;
	}

	// Network-First para navegación (HTML)
	if (event.request.mode === 'navigate' || requestUrl.pathname === '/') {
		event.respondWith(
			fetch(event.request).then((networkResponse) => {
				return caches.open(CACHE_NAME).then((cache) => {
					cache.put(event.request, networkResponse.clone());
					return networkResponse;
				});
			}).catch(() => {
				return caches.match(event.request);
			})
		);
	}
});

self.addEventListener("push", (event) => {
	if (!event.data) return;

	try {
		const payload = event.data.json();
		const title = payload.title || "TrainingView";

		const options = {
			body: payload.body || "",
			icon: payload.icon || "/icon-192x192.png",
			badge: payload.badge || "/icon-192x192.png",
			image: payload.image || undefined,
			vibrate: payload.vibrate || [100, 50, 100],
			tag: payload.tag || undefined,
			renotify: Boolean(payload.renotify),
			silent: Boolean(payload.silent),
			requireInteraction: Boolean(payload.requireInteraction),
			actions: Array.isArray(payload.actions) ? payload.actions : [],
			data: {
				url: payload.url || (payload.data && payload.data.url) || "/",
				actionUrls: payload.actionUrls || (payload.data && payload.data.actionUrls) || {},
				dateOfArrival: Date.now(),
				extra: payload.data || {},
			},
		};

		if (typeof payload.badgeCount === "number" && "setAppBadge" in navigator) {
			navigator.setAppBadge(payload.badgeCount).catch(() => {});
		}

		event.waitUntil(self.registration.showNotification(title, options));
	} catch (err) {
		console.error("Error procesando notificación push:", err);
	}
});

self.addEventListener("notificationclick", (event) => {
	event.notification.close();

	const notificationData = event.notification.data || {};
	let targetUrl = notificationData.url || "/";

	if (event.action && notificationData.actionUrls && notificationData.actionUrls[event.action]) {
		targetUrl = notificationData.actionUrls[event.action];
	}

	if ("clearAppBadge" in navigator) {
		navigator.clearAppBadge().catch(() => {});
	}

	const urlToNavigate = new URL(targetUrl, self.location.origin).href;

	event.waitUntil(
		clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
			for (const client of windowClients) {
				if (client.url === urlToNavigate && "focus" in client) {
					return client.focus();
				}
			}
			if (windowClients.length > 0) {
				const client = windowClients[0];
				if ("focus" in client) client.focus();
				if ("navigate" in client) return client.navigate(urlToNavigate);
				return client;
			}
			if (clients.openWindow) {
				return clients.openWindow(urlToNavigate);
			}
		})
	);
});
`;

  return new NextResponse(script, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}

import { NextResponse } from 'next/server';

export const dynamic = 'force-static';

export async function GET() {
  const version = process.env.RAILWAY_GIT_COMMIT_SHA || Date.now().toString();
  const isMswEnabled = process.env.NEXT_PUBLIC_MOCK_API === 'true';

  const script = `// BUILD_VERSION: ${version}
${isMswEnabled ? "importScripts('/mockServiceWorker.js');" : ''}

self.addEventListener("install", () => {
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	event.waitUntil(clients.claim());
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

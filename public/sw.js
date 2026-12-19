importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

async function handleRequest(event) {
	const url = new URL(event.request.url);
	if (!url.pathname.startsWith("/scramjet/")) {
		return fetch(event.request);
	}
	try {
		await scramjet.loadConfig();
		if (scramjet.route(event)) {
			return await scramjet.fetch(event);
		}
	} catch (err) {
		console.error("Scramjet SW error:", err);
	}
	return fetch(event.request);
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
	event.respondWith(handleRequest(event));
});

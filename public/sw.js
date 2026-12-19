importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker({
    files: {
        wasm: "/scram/scramjet.wasm.wasm",
        all: "/scram/scramjet.all.js",
        sync: "/scram/scramjet.sync.js",
    },
});

self.addEventListener("fetch", (event) => {
    event.respondWith(
        (async () => {
            await scramjet.loadConfig();
            if (scramjet.route(event)) {
                return scramjet.fetch(event);
            }
            return fetch(event.request);
        })()
    );
});

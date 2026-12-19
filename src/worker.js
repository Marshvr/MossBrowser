export default {
    async fetch(request, env) {
        const response = await env.ASSETS.fetch(request);
        const headers = new Headers(response.headers);
        headers.set("Cross-Origin-Opener-Policy", "same-origin");
        headers.set("Cross-Origin-Embedder-Policy", "require-corp");

        const url = new URL(request.url);
        if (url.pathname.endsWith(".wasm")) {
            headers.set("Content-Type", "application/wasm");
        }

        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
        });
    },
};

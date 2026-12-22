const SZ_MAP = {
    "1v1.lol": "1v1-lol",
    "paper.io 2": "paperio2",
    "hole.io": "holeio",
    "snake.io": "snake-io",
    "snow rider 3d": "snowrider",
    "minecraft classic": "minecraft",
    "jetpack joyride": "jetpackjoyride",
    "fruit ninja": "fruitninja",
    "cut the rope": "ctr",
    "fireboy and watergirl": "fireboywatergirlforesttemple",
    "world's hardest game": "worlds-hardest-game",
    "the impossible quiz": "the-impossible-quiz",
    "pac-man": "pacman",
    "cluster rush": "cluster",
    "moto x3m": "motox3m",
    "run 3": "run3"
};
function launchLocalHtmlGame(iframe, title) {
    const clean = String(title || "Game").replace(/\s*#\d+$/, "").trim().toLowerCase();
    const slug = SZ_MAP[clean] || clean.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const host = ["https:", "", "sz-games.github.io"].join("/");
    const gameUrl = `${host}/${slug}/`;
    const safeName = String(title || "Game").replace(/[<>&"']/g, "");
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{margin:0;padding:0;box-sizing:border-box;font-family:Arial,sans-serif}body{background:#111;overflow:hidden}#ld{position:fixed;inset:0;background:#1b1b1b;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;z-index:9}.sp{width:30px;height:30px;border:4px solid #333;border-top-color:#4ade80;border-radius:50%;animation:r 1s linear infinite}@keyframes r{to{transform:rotate(360deg)}}button{padding:8px 16px;border:none;border-radius:8px;background:#4ade80;color:#071b0d;font-weight:800;cursor:pointer}iframe{width:100vw;height:100vh;border:none}</style></head><body><div id="ld"><img src="${host}/G.png" width="48"><div class="sp"></div><div>Loading ${safeName}</div><button onclick="document.getElementById('ld').remove()">Skip Loading</button></div><iframe src="${gameUrl}" allowfullscreen></iframe><script>setTimeout(()=>{document.getElementById('ld')?.remove();},900);<\/script></body></html>`;
    iframe.removeAttribute("src");
    iframe.srcdoc = html;
}

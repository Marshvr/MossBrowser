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
    iframe.removeAttribute("srcdoc");
    iframe.src = `${host}/${slug}/`;
}

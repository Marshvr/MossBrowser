const REAL_GAME_URLS = {
    "Slope": "https://github.io",
    "1v1.LOL": "https://github.io",
    "Retro Bowl": "https://github.io",
    "Subway Surfers": "https://github.io",
    "Minecraft Classic": "https://minecraft.net",
    "2048": "https://play2048.co",
    "Flappy Bird": "https://flappybird.io",
    "Drift Hunters": "https://github.io",
    "Moto X3M": "https://github.io",
    "Snake.io": "https://slither.io",
    "Tetris": "https://tetris.com",
    "Basket Random": "https://github.io",
    "Cookie Clicker": "https://dashnet.org",
    "Run 3": "https://github.io",
    "Geometry Dash": "https://github.io",
    "Tunnel Rush": "https://github.io",
    "Snow Rider 3D": "https://github.io",
    "Stickman Hook": "https://github.io",
    "Drive Mad": "https://github.io",
    "BitLife": "https://github.io"
};

function launchLocalHtmlGame(iframe, title, category) {
    const cleanTitle = String(title || "Arcade").replace(/\s*#\d+$/, "").trim();
    const realUrl = REAL_GAME_URLS[cleanTitle];

    if (realUrl) {
        iframe.removeAttribute("srcdoc");
        iframe.src = realUrl;
        return;
    }

    const safeTitle = String(title || "Game").replace(/[<>&"']/g, "");
    const mode = /shooter|1v1|krunker|shell|zombs|doom|quake|space/i.test(title + category)
        ? "shooter"
        : (/puzzle|2048|tetris|sudoku|chess|checkers|minesweeper|wordle/i.test(title + category)
            ? "catch"
            : "runner");

    iframe.removeAttribute("src");
    iframe.srcdoc = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  html, body { margin:0; padding:0; width:100%; height:100%; background:#070d09; color:#fff; font-family:Inter,Arial,sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; overflow:hidden; }
  .hud { display:flex; gap:18px; font-weight:800; font-size:15px; color:#4ade80; margin-bottom:10px; }
  canvas { background:#0f1912; border:2px solid #263b2c; border-radius:14px; box-shadow:0 12px 35px rgba(0,0,0,0.7); }
  .hint { margin-top:10px; font-size:12px; color:#8ca193; }
</style>
</head>
<body>
  <div class="hud"><span>${safeTitle}</span><span id="sc">Score: 0</span><span id="hi">Best: 0</span></div>
  <canvas id="c" width="640" height="380"></canvas>
  <div class="hint">Controls: Arrow Keys / WASD / Space / Click to Jump or Shoot</div>
<script>
const c = document.getElementById("c"), ctx = c.getContext("2d");
const mode = "${mode}";
let score = 0, best = Number(localStorage.getItem("moss_hi_" + ${JSON.stringify(safeTitle)}) || 0);
let over = false, tick = 0;
const player = { x: mode === "runner" ? 90 : 300, y: mode === "runner" ? 300 : 330, w: 32, h: 32, vy: 0 };
const items = new Array(), bullets = new Array();
const keys = {};

document.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (over && (e.key === " " || e.key === "Enter")) reset();
  if (!over && mode === "runner" && (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") && player.y >= 298) player.vy = -13;
  if (!over && mode === "shooter" && e.key === " ") bullets.push({ x: player.x + 13, y: player.y - 8 });
});
document.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
c.addEventListener("pointerdown", () => {
  if (over) { reset(); return; }
  if (mode === "runner" && player.y >= 298) player.vy = -13;
  if (mode === "shooter") bullets.push({ x: player.x + 13, y: player.y - 8 });
});

function reset() {
  score = 0; over = false; tick = 0;
  items.length = 0; bullets.length = 0;
  player.x = mode === "runner" ? 90 : 300;
  player.y = mode === "runner" ? 300 : 330;
  player.vy = 0;
}

function loop() {
  ctx.clearRect(0, 0, c.width, c.height);
  if (!over) {
    tick++;
    if (mode === "runner") {
      player.vy += 0.68;
      player.y = Math.min(300, player.y + player.vy);
      if (tick % Math.max(38, 75 - Math.floor(score / 5)) === 0) {
        items.push({ x: 650, y: 304, w: 24, h: 28, speed: 5.5 + Math.min(5, score * 0.08) });
      }
      if (tick % 10 === 0) score++;
    } else {
      if (keys["arrowleft"] || keys["a"]) player.x = Math.max(10, player.x - 6.5);
      if (keys["arrowright"] || keys["d"]) player.x = Math.min(598, player.x + 6.5);
      if (tick % 32 === 0) {
        items.push({ x: 20 + Math.random() * 580, y: -24, w: 26, h: 26, speed: 3.2 + Math.min(4, score * 0.06) });
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      bullets[i].y -= 9;
      if (bullets[i].y < -10) bullets.splice(i, 1);
    }

    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (mode === "runner") {
        it.x -= it.speed;
        if (it.x < -30) { items.splice(i, 1); continue; }
      } else {
        it.y += it.speed;
        if (it.y > 390) {
          items.splice(i, 1);
          if (mode === "shooter") over = true;
          continue;
        }
      }

      let hitBullet = false;
      for (let b = bullets.length - 1; b >= 0; b--) {
        if (bullets[b].x < it.x + it.w && bullets[b].x + 6 > it.x && bullets[b].y < it.y + it.h && bullets[b].y + 12 > it.y) {
          bullets.splice(b, 1);
          hitBullet = true;
          score += 5;
          break;
        }
      }
      if (hitBullet) { items.splice(i, 1); continue; }

      if (player.x < it.x + it.w && player.x + player.w > it.x && player.y < it.y + it.h && player.y + player.h > it.y) {
        if (mode === "catch") { items.splice(i, 1); score += 5; }
        else { over = true; }
      }
    }

    if (score > best) { best = score; localStorage.setItem("moss_hi_" + ${JSON.stringify(safeTitle)}, best); }
  }

  ctx.fillStyle = "#1e3024";
  ctx.fillRect(0, 332, 640, 48);

  ctx.fillStyle = "#4ade80";
  ctx.fillRect(player.x, player.y, player.w, player.h);

  ctx.fillStyle = mode === "catch" ? "#fbbf24" : "#f87171";
  for (const it of items) ctx.fillRect(it.x, it.y, it.w, it.h);

  ctx.fillStyle = "#38bdf8";
  for (const b of bullets) ctx.fillRect(b.x, b.y, 6, 12);

  document.getElementById("sc").textContent = "Score: " + score;
  document.getElementById("hi").textContent = "Best: " + best;

  if (over) {
    ctx.fillStyle = "rgba(7,13,9,0.82)";
    ctx.fillRect(0, 0, 640, 380);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 28px Inter,sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", 320, 175);
    ctx.font = "600 15px Inter,sans-serif";
    ctx.fillStyle = "#4ade80";
    ctx.fillText("Click or Press Space to Play Again", 320, 210);
  }
  requestAnimationFrame(loop);
}
loop();
</script>
</body>
</html>`;
}

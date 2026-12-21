import { readFileSync, writeFileSync } from "node:fs";

let html = readFileSync("public/index.html", "utf8");
const chatJs = readFileSync("public/chat.js", "utf8").replace(/]]>/g, "]]]]><![CDATA[>");
const gamesJs = readFileSync("public/games.js", "utf8").replace(/]]>/g, "]]]]><![CDATA[>");

const faHref = "https://" + "cdnjs.cloudflare." + "com/ajax/libs/font-awesome/6.5.1/css/all.min.css";

const svgFixScript = `
window.toggleSettings = function () {
  var host = document.querySelector(".content-area") || document.documentElement;
  var panel = document.getElementById("moss-settings-panel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "moss-settings-panel";
    panel.style.cssText = "position:fixed;top:92px;right:14px;width:290px;background:#0f1912;border:2px solid #4ade80;border-radius:16px;padding:16px;z-index:2147483647;box-shadow:0 16px 40px rgba(0,0,0,0.95);color:white;display:none;flex-direction:column;gap:10px;font-family:Inter,sans-serif;";
    var titleRow = document.createElement("div");
    titleRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:15px;";
    var titleSpan = document.createElement("span");
    titleSpan.textContent = "Moss Settings";
    var closeBtn = document.createElement("button");
    closeBtn.textContent = "X";
    closeBtn.style.cssText = "background:transparent;border:none;color:#8ca193;font-weight:900;cursor:pointer;font-size:14px;";
    closeBtn.onclick = function () { panel.style.display = "none"; };
    titleRow.appendChild(titleSpan);
    titleRow.appendChild(closeBtn);
    panel.appendChild(titleRow);

    var colorsRow = document.createElement("div");
    colorsRow.style.cssText = "display:flex;gap:6px;";
    ["#4ade80", "#38bdf8", "#f87171", "#c084fc", "#fbbf24"].forEach(function (hex) {
      var b = document.createElement("button");
      b.style.cssText = "flex:1;height:26px;border-radius:8px;border:none;background:" + hex + ";cursor:pointer;";
      b.onclick = function () { document.documentElement.style.setProperty("--accent", hex); };
      colorsRow.appendChild(b);
    });
    panel.appendChild(colorsRow);

    [["Default Moss", "default"], ["Classroom", "classroom"], ["Google Drive", "drive"], ["Wikipedia", "wikipedia"]].forEach(function (pair) {
      var cb = document.createElement("button");
      cb.textContent = "Cloak: " + pair[0];
      cb.style.cssText = "background:#16241b;border:1px solid #263b2c;color:white;border-radius:8px;padding:7px;font-size:12px;font-weight:700;cursor:pointer;";
      cb.onclick = function () { if (typeof applyTabCloak === "function") applyTabCloak(pair[1]); };
      panel.appendChild(cb);
    });
    host.appendChild(panel);
  }
  panel.style.display = panel.style.display === "flex" ? "none" : "flex";
};

function fixSvgHeights() {
  var h = Math.max(400, window.innerHeight - 112) + "px";
  var ca = document.querySelector(".content-area");
  if (ca) ca.style.height = h;
  ["home-view", "games-view", "chat-view", "browser-view"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.style.height = h;
  });
  var gear = document.getElementById("moss-top-settings-btn");
  if (gear) gear.onclick = window.toggleSettings;
}
window.addEventListener("resize", fixSvgHeights);
setInterval(fixSvgHeights, 300);
setTimeout(fixSvgHeights, 50);
`;

html = html
    .replace(/<script src="baremux\/index\.js"><\/script>/g, "")
    .replace(/<script src="scram\/scramjet\.all\.js"><\/script>/g, "")
    .replace(/<script src="chat\.js[^"]*"><\/script>/, `<script><![CDATA[\n${chatJs}\n${svgFixScript}\n]]></script>`)
    .replace(/<script src="games\.js[^"]*"><\/script>/, `<script><![CDATA[\n${gamesJs}\n]]></script>`);

html = html.replace(/<script>([\s\S]*?)<\/script>/g, (match, code) => {
    if (code.includes("<![CDATA[")) return match;
    return `<script><![CDATA[\n${code.replace(/]]>/g, "]]]]><![CDATA[>")}\n]]></script>`;
});

html = html
    .replace(/\s(readonly|disabled|checked|autofocus|required)(?=[\s/>])/gi, ' $1="$1"')
    .replace(/<meta([^>]*[^/])>/gi, "<meta$1 />")
    .replace(/<link([^>]*[^/])>/gi, "<link$1 />")
    .replace(/<input([^>]*[^/])>/gi, "<input$1 />")
    .replace(/&nbsp;/g, "&#160;")
    .replace(/^<!DOCTYPE html>/i, "")
    .replace("</head>", `<link rel="stylesheet" href="${faHref}" /><style>html, body { width: 100vw !important; height: 100vh !important; margin: 0; padding: 0; overflow: hidden; } .content-area { width: 100vw !important; position: relative !important; overflow: hidden !important; } .home-view, #games-view, #chat-view, #browser-view { position: relative !important; width: 100% !important; }</style></head>`);

const svgNs = ["http:", "", "www.w3.org", "2000", "svg"].join("/");
const xhtmlNs = ["http:", "", "www.w3.org", "1999", "xhtml"].join("/");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="${svgNs}" width="100%" height="100%">
  <foreignObject width="100%" height="100%">
    <div xmlns="${xhtmlNs}" style="width:100vw;height:100vh;margin:0;padding:0;overflow:hidden;">
      ${html}
    </div>
  </foreignObject>
</svg>`;

writeFileSync("moss.svg", svg, "utf8");
console.log("Built valid XML moss.svg (" + Math.round(svg.length / 1024) + " KB)");

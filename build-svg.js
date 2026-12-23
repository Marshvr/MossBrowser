import { readFileSync, writeFileSync } from "node:fs";

let html = readFileSync("public/index.html", "utf8");
const chatJs = readFileSync("public/chat.js", "utf8").replace(/]]>/g, "]]]]><![CDATA[>");
const gamesJs = readFileSync("public/games.js", "utf8").replace(/]]>/g, "]]]]><![CDATA[>");
const faHref = "https://" + "cdnjs.cloudflare." + "com/ajax/libs/font-awesome/6.5.1/css/all.min.css";
const svgNs = ["http:", "", "www.w3.org", "2000", "svg"].join("/");
const xhtmlNs = ["http:", "", "www.w3.org", "1999", "xhtml"].join("/");

const svgBootFix = `
(function () {
  var origSwitchTab = window.switchTab;
  window.switchTab = function (id) {
    if (typeof origSwitchTab === "function") origSwitchTab(id);
    var hv = document.getElementById("home-view");
    if (hv && hv.style.display !== "none") {
      hv.style.cssText = "position:relative;flex:1;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;z-index:5;";
    }
    ["games-view", "chat-view", "browser-view"].forEach(function (vid) {
      var el = document.getElementById(vid);
      if (el && el.style.display !== "none") {
        el.style.position = "relative";
        el.style.flex = "1";
        el.style.width = "100%";
        el.style.height = "100%";
      }
    });
  };
  if (typeof activeTabId !== "undefined" && activeTabId) window.switchTab(activeTabId);

  function openSvgSettings(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var host = document.querySelector(".content-area") || document.documentElement;
    var panel = document.getElementById("moss-settings-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "moss-settings-panel";
      panel.style.cssText = "position:fixed;top:92px;right:14px;width:290px;background:#0f1912;border:2px solid #4ade80;border-radius:16px;padding:16px;z-index:2147483647;box-shadow:0 16px 40px rgba(0,0,0,0.95);color:white;display:none;flex-direction:column;gap:10px;font-family:Inter,sans-serif;";
      var headerRow = document.createElement("div");
      headerRow.style.cssText = "display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:15px;";
      var titleEl = document.createElement("span");
      titleEl.textContent = "Moss Settings";
      var closeEl = document.createElement("button");
      closeEl.textContent = "X";
      closeEl.style.cssText = "background:transparent;border:none;color:#8ca193;font-weight:900;cursor:pointer;font-size:14px;";
      closeEl.addEventListener("click", function () { panel.style.display = "none"; });
      headerRow.appendChild(titleEl);
      headerRow.appendChild(closeEl);
      panel.appendChild(headerRow);

      var colorsRow = document.createElement("div");
      colorsRow.style.cssText = "display:flex;gap:6px;";
      ["#4ade80", "#38bdf8", "#f87171", "#c084fc", "#fbbf24"].forEach(function (hex) {
        var swatch = document.createElement("button");
        swatch.style.cssText = "flex:1;height:26px;border-radius:8px;border:none;background:" + hex + ";cursor:pointer;";
        swatch.addEventListener("click", function () { document.documentElement.style.setProperty("--accent", hex); });
        colorsRow.appendChild(swatch);
      });
      panel.appendChild(colorsRow);

      var prevBtn = document.createElement("button");
      prevBtn.textContent = localStorage.getItem("moss_prevent_close") === "1" ? "Prevent Closing Tab: ON" : "Prevent Closing Tab: OFF";
      prevBtn.style.cssText = "background:#16241b;border:1px solid #263b2c;color:#4ade80;border-radius:8px;padding:8px;font-size:12px;font-weight:800;cursor:pointer;";
      prevBtn.addEventListener("click", function () {
        var next = localStorage.getItem("moss_prevent_close") === "1" ? "0" : "1";
        localStorage.setItem("moss_prevent_close", next);
        prevBtn.textContent = next === "1" ? "Prevent Closing Tab: ON" : "Prevent Closing Tab: OFF";
      });
      panel.appendChild(prevBtn);

      [["Default Moss", "default"], ["Classroom", "classroom"], ["Google Drive", "drive"], ["Wikipedia", "wikipedia"]].forEach(function (pair) {
        var cloakBtn = document.createElement("button");
        cloakBtn.textContent = "Cloak: " + pair[0];
        cloakBtn.style.cssText = "background:#16241b;border:1px solid #263b2c;color:white;border-radius:8px;padding:7px;font-size:12px;font-weight:700;cursor:pointer;";
        cloakBtn.addEventListener("click", function () { if (typeof applyTabCloak === "function") applyTabCloak(pair[1]); });
        panel.appendChild(cloakBtn);
      });
      host.appendChild(panel);
    }
    panel.style.display = panel.style.display === "flex" ? "none" : "flex";
  }
  window.toggleSettings = openSvgSettings;
  var gearBtn = document.getElementById("moss-top-settings-btn");
  if (gearBtn) {
    gearBtn.removeAttribute("onclick");
    gearBtn.addEventListener("click", openSvgSettings);
  }
})();
`;

html = html
    .replace(/<link[^>]*dynamic-favicon[^\n]*/gi, "")
    .replace(/<svg class="santa-hat"[^>]*>[\s\S]*?<\/svg>/gi, "")
    .replace(/<script src="baremux\/index\.js"><\/script>/g, "")
    .replace(/<script src="scram\/scramjet\.all\.js"><\/script>/g, "")
    .replace(/<script src="chat\.js[^"]*"><\/script>/, () => `<script><![CDATA[\n${chatJs}\n]]></script>`)
    .replace(/<script src="games\.js[^"]*"><\/script>/, () => `<script><![CDATA[\n${gamesJs}\n]]></script>`);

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
    .replace("</head>", `<link rel="stylesheet" href="${faHref}" /><style>html, body { width: 100vw !important; height: 100vh !important; margin: 0; padding: 0; display: flex; flex-direction: column; overflow: hidden; } .content-area { flex: 1 !important; display: flex !important; width: 100vw !important; height: calc(100vh - 112px) !important; position: relative !important; overflow: hidden !important; } .home-view, #games-view, #chat-view, #browser-view { position: relative !important; width: 100% !important; height: 100% !important; }</style></head>`)
    .replace("</body>", `<script><![CDATA[\n${svgBootFix}\n]]></script></body>`);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="${svgNs}" width="100%" height="100%">
  <foreignObject width="100%" height="100%">
    <div xmlns="${xhtmlNs}" style="width:100vw;height:100vh;margin:0;padding:0;overflow:hidden;">
      ${html}
    </div>
  </foreignObject>
</svg>`;

writeFileSync("moss.svg", svg, "utf8");
console.log("Built moss.svg (" + Math.round(svg.length / 1024) + " KB)");

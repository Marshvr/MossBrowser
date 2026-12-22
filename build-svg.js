import { readFileSync, writeFileSync } from "node:fs";

let html = readFileSync("public/index.html", "utf8");
const chatJs = readFileSync("public/chat.js", "utf8")
    .replace(/document\.body\.appendChild/g, "(document.getElementById('moss-svg-body') || document.documentElement).appendChild")
    .replace(/]]>/g, "]]]]><![CDATA[>");
const gamesJs = readFileSync("public/games.js", "utf8").replace(/]]>/g, "]]]]><![CDATA[>");
const faHref = "https://" + "cdnjs.cloudflare." + "com/ajax/libs/font-awesome/6.5.1/css/all.min.css";

const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/i);
const baseCss = styleMatch ? styleMatch[1] : "";
const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
let bodyInner = bodyMatch ? bodyMatch[1] : html;

bodyInner = bodyInner
    .replace(/<script src="chat\.js[^"]*"><\/script>/, () => `<script><![CDATA[\n${chatJs}\n]]></script>`)
    .replace(/<script src="games\.js[^"]*"><\/script>/, () => `<script><![CDATA[\n${gamesJs}\n]]></script>`);

bodyInner = bodyInner.replace(/<script>([\s\S]*?)<\/script>/g, (match, code) => {
    if (code.includes("<![CDATA[")) return match;
    return `<script><![CDATA[\n${code.replace(/]]>/g, "]]]]><![CDATA[>")}\n]]></script>`;
});

bodyInner = bodyInner
    .replace(/\s(readonly|disabled|checked|autofocus|required)(?=[\s/>])/gi, ' $1="$1"')
    .replace(/<input([^>]*[^/])>/gi, "<input$1 />")
    .replace(/&nbsp;/g, "&#160;");

const svgSafeSettings = `
window.toggleSettings = function () {
  var host = document.getElementById("moss-svg-body") || document.documentElement;
  var panel = document.getElementById("moss-settings-panel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "moss-settings-panel";
    panel.style.cssText = "position:fixed;top:92px;right:14px;width:290px;background:#0f1912;border:2px solid #4ade80;border-radius:16px;padding:16px;z-index:2147483647;box-shadow:0 16px 40px rgba(0,0,0,0.95);color:white;display:none;flex-direction:column;gap:10px;font-family:Inter,sans-serif;";
    var top = document.createElement("div");
    top.style.cssText = "display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:15px;";
    var lbl = document.createElement("span");
    lbl.textContent = "Moss Settings";
    var cls = document.createElement("button");
    cls.textContent = "X";
    cls.style.cssText = "background:transparent;border:none;color:#8ca193;font-weight:900;cursor:pointer;font-size:14px;";
    cls.onclick = function () { panel.style.display = "none"; };
    top.appendChild(lbl);
    top.appendChild(cls);
    panel.appendChild(top);

    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:6px;";
    ["#4ade80", "#38bdf8", "#f87171", "#c084fc", "#fbbf24"].forEach(function (hex) {
      var b = document.createElement("button");
      b.style.cssText = "flex:1;height:26px;border-radius:8px;border:none;background:" + hex + ";cursor:pointer;";
      b.onclick = function () {
        var root = document.getElementById("moss-svg-body");
        if (root) root.style.setProperty("--accent", hex);
      };
      row.appendChild(b);
    });
    panel.appendChild(row);

    var prevBtn = document.createElement("button");
    prevBtn.textContent = localStorage.getItem("moss_prevent_close") === "1" ? "Prevent Close: ON" : "Prevent Close: OFF";
    prevBtn.style.cssText = "background:#16241b;border:1px solid #263b2c;color:#4ade80;border-radius:8px;padding:8px;font-size:12px;font-weight:800;cursor:pointer;";
    prevBtn.onclick = function () {
      var next = localStorage.getItem("moss_prevent_close") === "1" ? "0" : "1";
      localStorage.setItem("moss_prevent_close", next);
      prevBtn.textContent = next === "1" ? "Prevent Close: ON" : "Prevent Close: OFF";
    };
    panel.appendChild(prevBtn);
    host.appendChild(panel);
  }
  panel.style.display = panel.style.display === "flex" ? "none" : "flex";
};
`;

const svgNs = ["http:", "", "www.w3.org", "2000", "svg"].join("/");
const xhtmlNs = ["http:", "", "www.w3.org", "1999", "xhtml"].join("/");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="${svgNs}" width="100%" height="100%">
  <foreignObject width="100%" height="100%">
    <div xmlns="${xhtmlNs}" id="moss-svg-body" style="width:100vw;height:100vh;margin:0;padding:0;display:flex;flex-direction:column;overflow:hidden;background:radial-gradient(circle at 50% 18%, #102417 0%, #070d09 75%);color:#fff;font-family:Inter,system-ui,sans-serif;">
      <link rel="stylesheet" href="${faHref}" />
      <style><![CDATA[
${baseCss}
.content-area { flex: 1; display: flex; width: 100%; height: calc(100vh - 112px); position: relative; overflow: hidden; }
.home-view { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; position: relative; }
#games-view, #chat-view, #browser-view { width: 100%; height: 100%; position: relative; }
      ]]></style>
      ${bodyInner}
      <script><![CDATA[\n${svgSafeSettings}\n]]></script>
    </div>
  </foreignObject>
</svg>`;

writeFileSync("moss.svg", svg, "utf8");
console.log("Built unwrapped XHTML moss.svg (" + Math.round(svg.length / 1024) + " KB)");

import { readFileSync, writeFileSync } from "node:fs";

let html = readFileSync("public/index.html", "utf8");
const chatJs = readFileSync("public/chat.js", "utf8")
    .replace(/document\.body\.appendChild/g, "(document.querySelector('.content-area') || document.documentElement).appendChild")
    .replace(/<input([^>]*[^/])>/gi, "<input$1 />")
    .replace(/\s(checked)(?=[\s/>])/gi, ' checked="checked"')
    .replace(/]]>/g, "]]]]><![CDATA[>");
const gamesJs = readFileSync("public/games.js", "utf8").replace(/]]>/g, "]]]]><![CDATA[>");
const faHref = "https://" + "cdnjs.cloudflare." + "com/ajax/libs/font-awesome/6.5.1/css/all.min.css";

html = html
    .replace(/<link[^>]*dynamic-favicon[^\n]*/gi, "")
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
    .replace("</head>", `<link rel="stylesheet" href="${faHref}" /><style>html, body { width: 100vw !important; height: 100vh !important; margin: 0; padding: 0; display: flex; flex-direction: column; overflow: hidden; } .content-area { flex: 1 !important; display: flex !important; width: 100vw !important; height: calc(100vh - 112px) !important; position: relative !important; overflow: hidden !important; } .home-view, #games-view, #chat-view, #browser-view { position: relative !important; width: 100% !important; height: 100% !important; }</style></head>`);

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

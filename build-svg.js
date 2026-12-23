import { readFileSync, writeFileSync } from "node:fs";

let html = readFileSync("public/index.html", "utf8");
const chatJs = readFileSync("public/chat.js", "utf8")
    .replace(/localStorage\.getItem/g, "mossGet")
    .replace(/localStorage\.setItem/g, "mossSet")
    .replace(/localStorage\.removeItem\(([^)]+)\)/g, "mossSet($1, '')");
const gamesJs = readFileSync("public/games.js", "utf8")
    .replace(/localStorage\.getItem/g, "mossGet")
    .replace(/localStorage\.setItem/g, "mossSet");
const faHref = "https://" + "cdnjs.cloudflare." + "com/ajax/libs/font-awesome/6.5.1/css/all.min.css";

html = html
    .replace(/<script src="baremux\/index\.js"><\/script>/g, "")
    .replace(/<script src="scram\/scramjet\.all\.js"><\/script>/g, "")
    .replace(/<script src="chat\.js[^"]*"><\/script>/, () => `<script>${chatJs}<\/script>`)
    .replace(/<script src="games\.js[^"]*"><\/script>/, () => `<script>${gamesJs}<\/script>`)
    .replace("</head>", `<link rel="stylesheet" href="${faHref}"></head>`);

const b64 = Buffer.from(html, "utf8").toString("base64");
const svgNs = ["http:", "", "www.w3.org", "2000", "svg"].join("/");
const xhtmlNs = ["http:", "", "www.w3.org", "1999", "xhtml"].join("/");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="${svgNs}" width="100%" height="100%">
  <foreignObject width="100%" height="100%">
    <div xmlns="${xhtmlNs}" style="width:100vw;height:100vh;margin:0;padding:0;overflow:hidden;">
      <iframe src="data:text/html;charset=utf-8;base64,${b64}" style="position:fixed;inset:0;width:100vw;height:100vh;border:none;margin:0;padding:0;" allowfullscreen="allowfullscreen"></iframe>
    </div>
  </foreignObject>
</svg>`;

writeFileSync("moss.svg", svg, "utf8");
console.log("Built base64 HTML5 moss.svg (" + Math.round(svg.length / 1024) + " KB)");

function getVerifiedGameUrl(rawTitle) {
    const clean = String(rawTitle || "").replace(/\s*#\d+$/, "").trim().toLowerCase();
    const base = ["https:", "", "gnhustgames.github.io"].join("/") + "/";
    const gameMap = {
        "slope": "slope/",
        "1v1.lol": "1v1-lol/",
        "retro bowl": "retro-bowl/",
        "subway surfers": "subway-surfers/",
        "drift hunters": "drift-hunters/",
        "moto x3m": "moto-x3m/",
        "basket random": "basket-random/",
        "run 3": "run-3/",
        "geometry dash": "geometry-dash/",
        "cookie clicker": "cookie-clicker/",
        "bitlife": "bitlife/",
        "tunnel rush": "tunnel-rush/",
        "snow rider 3d": "snow-rider-3d/",
        "stickman hook": "stickman-hook/",
        "happy wheels": "happy-wheels/",
        "paper.io 2": "paper-io-2/",
        "hole.io": "hole-io/",
        "temple run 2": "temple-run-2/",
        "crossy road": "crossy-road/",
        "jetpack joyride": "jetpack-joyride/",
        "fruit ninja": "fruit-ninja/",
        "cut the rope": "cut-the-rope/",
        "bad ice cream": "bad-ice-cream/",
        "fireboy and watergirl": "fireboy-and-watergirl/",
        "vex 7": "vex-7/",
        "ovo": "ovo/",
        "rooftop snipers": "rooftop-snipers/",
        "getaway shootout": "getaway-shootout/",
        "soccer random": "soccer-random/",
        "volley random": "volley-random/",
        "boxing random": "boxing-random/",
        "drive mad": "drive-mad/",
        "eggy car": "eggy-car/",
        "cluster rush": "cluster-rush/",
        "smash karts": "smash-karts/",
        "time shooter 3": "time-shooter-3/",
        "funny shooter 2": "funny-shooter-2/",
        "world's hardest game": "worlds-hardest-game/",
        "the impossible quiz": "the-impossible-quiz/",
        "among us": "among-us/",
        "minesweeper": "minesweeper/",
        "superhot": "superhot/",
        "doom": "doom/",
        "tetris": "tetris/",
        "flappy bird": "flappy-bird/",
        "wordle": "wordle/",
        "chess": "chess/",
        "hextris": "hextris/",
        "pac-man": "pacman/"
    };

    if (clean === "minecraft classic") {
        return ["https:", "", "classic.minecraft.net"].join("/") + "/";
    }
    if (clean === "2048") {
        return ["https:", "", "play2048.co"].join("/") + "/";
    }
    if (gameMap[clean]) {
        return base + gameMap[clean];
    }
    return "";
}

function launchLocalHtmlGame(iframe, title, category) {
    const verifiedUrl = getVerifiedGameUrl(title);
    if (verifiedUrl) {
        iframe.removeAttribute("srcdoc");
        if (typeof scramjetController !== "undefined" && scramjetController && typeof bareMuxReady !== "undefined" && bareMuxReady) {
            iframe.src = scramjetController.encodeUrl(verifiedUrl);
        } else {
            iframe.src = verifiedUrl;
        }
        return;
    }

    const safeTitle = String(title || "Game").replace(/[<>&"']/g, "");
    const mode = /shooter|1v1|krunker|shell|zombs|doom|quake|space|galaga|invaders/i.test(title + category)
        ? "shooter"
        : (/puzzle|2048|tetris|sudoku|chess|checkers|minesweeper|wordle|suika|cookie/i.test(title + category)
            ? "catch"
            : "runner");

    const gameHtml = [
        "<!DOCTYPE html><html><head><meta charset='UTF-8'><style>",
        "html,body{margin:0;padding:0;width:100%;height:100%;background:#070d09;color:#fff;font-family:Inter,Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;}",
        ".hud{display:flex;gap:18px;font-weight:800;font-size:15px;color:#4ade80;margin-bottom:10px;}",
        "canvas{background:#0f1912;border:2px solid #263b2c;border-radius:14px;box-shadow:0 12px 35px rgba(0,0,0,0.7);cursor:pointer;}",
        ".hint{margin-top:10px;font-size:12px;color:#8ca193;}",
        "</style></head><body>",
        "<div class='hud'><span>" + safeTitle + "</span><span id='sc'>Score: 0</span><span id='hi'>Best: 0</span></div>",
        "<canvas id='c' width='640' height='380'></canvas>",
        "<div class='hint'>Controls: Arrow Keys / WASD / Space / Click</div>",
        "<script>",
        "const c=document.getElementById('c'),ctx=c.getContext('2d'),mode='" + mode + "';",
        "let score=0,best=Number(localStorage.getItem('moss_hi_'+" + JSON.stringify(safeTitle) + ")||0),over=false,tick=0;",
        "const player={x:mode==='runner'?90:300,y:mode==='runner'?300:330,w:32,h:32,vy:0};",
        "const items=new Array(),bullets=new Array(),keys={};",
        "document.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(over&&(e.key===' '||e.key==='Enter'))reset();if(!over&&mode==='runner'&&(e.key===' '||e.key==='ArrowUp'||e.key.toLowerCase()==='w')&&player.y>=298)player.vy=-13.2;if(!over&&mode==='shooter'&&e.key===' ')bullets.push({x:player.x+13,y:player.y-8});});",
        "document.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});",
        "c.addEventListener('mousemove',e=>{if(mode!=='runner'&&!over){const r=c.getBoundingClientRect();player.x=Math.max(10,Math.min(598,(e.clientX-r.left)*(c.width/r.width)-16));}});",
        "c.addEventListener('pointerdown',()=>{if(over){reset();return;}if(mode==='runner'&&player.y>=298)player.vy=-13.2;if(mode==='shooter')bullets.push({x:player.x+13,y:player.y-8});});",
        "function reset(){score=0;over=false;tick=0;items.length=0;bullets.length=0;player.x=mode==='runner'?90:300;player.y=mode==='runner'?300:330;player.vy=0;}",
        "function loop(){ctx.clearRect(0,0,c.width,c.height);if(!over){tick++;if(mode==='runner'){player.vy+=0.68;player.y=Math.min(300,player.y+player.vy);if(tick%Math.max(38,75-Math.floor(score/5))===0)items.push({x:650,y:304,w:24,h:28,speed:5.5+Math.min(5,score*0.08)});if(tick%10===0)score++;}else{if(keys['arrowleft']||keys['a'])player.x=Math.max(10,player.x-6.5);if(keys['arrowright']||keys['d'])player.x=Math.min(598,player.x+6.5);if(tick%32===0)items.push({x:20+Math.random()*580,y:-24,w:26,h:26,speed:3.2+Math.min(4,score*0.06)});}",
        "for(let i=bullets.length-1;i>=0;i--){bullets[i].y-=9;if(bullets[i].y<-10)bullets.splice(i,1);}",
        "for(let i=items.length-1;i>=0;i--){const it=items[i];if(mode==='runner'){it.x-=it.speed;if(it.x<-30){items.splice(i,1);continue;}}else{it.y+=it.speed;if(it.y>390){items.splice(i,1);if(mode==='shooter')over=true;continue;}}let hit=false;for(let b=bullets.length-1;b>=0;b--){if(bullets[b].x<it.x+it.w&&bullets[b].x+6>it.x&&bullets[b].y<it.y+it.h&&bullets[b].y+12>it.y){bullets.splice(b,1);hit=true;score+=5;break;}}if(hit){items.splice(i,1);continue;}if(player.x<it.x+it.w&&player.x+player.w>it.x&&player.y<it.y+it.h&&player.y+player.h>it.y){if(mode==='catch'){items.splice(i,1);score+=5;}else{over=true;}}}",
        "if(score>best){best=score;localStorage.setItem('moss_hi_'+" + JSON.stringify(safeTitle) + ",best);}}",
        "ctx.fillStyle='#1e3024';ctx.fillRect(0,332,640,48);ctx.fillStyle='#4ade80';ctx.fillRect(player.x,player.y,player.w,player.h);ctx.fillStyle=mode==='catch'?'#fbbf24':'#f87171';for(const it of items)ctx.fillRect(it.x,it.y,it.w,it.h);ctx.fillStyle='#38bdf8';for(const b of bullets)ctx.fillRect(b.x,b.y,6,12);",
        "document.getElementById('sc').textContent='Score: '+score;document.getElementById('hi').textContent='Best: '+best;",
        "if(over){ctx.fillStyle='rgba(7,13,9,0.82)';ctx.fillRect(0,0,640,380);ctx.fillStyle='#fff';ctx.font='900 28px Inter,sans-serif';ctx.textAlign='center';ctx.fillText('GAME OVER',320,175);ctx.font='600 15px Inter,sans-serif';ctx.fillStyle='#4ade80';ctx.fillText('Click or Press Space to Play Again',320,210);}",
        "requestAnimationFrame(loop);}loop();",
        "<\/script></body></html>"
    ].join("");

    iframe.removeAttribute("src");
    iframe.srcdoc = gameHtml;
}

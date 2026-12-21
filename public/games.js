// Built-in Offline HTML5 Arcade Engine for Moss Browser (Zero external sites required)
function launchLocalHtmlGame(frame, title, cat) {
    const t = title.toLowerCase();
    let mode = "runner";
    if (t.includes("flappy") || t.includes("bird") || t.includes("fly") || t.includes("plane") || t.includes("jetpack")) mode = "flappy";
    else if (t.includes("snake") || t.includes("slither") || t.includes("worm") || t.includes("paper.io")) mode = "snake";
    else if (t.includes("2048") || t.includes("tetris") || t.includes("block") || t.includes("hextris") || t.includes("puzzle") || t.includes("suika") || t.includes("chess")) mode = "2048";
    else if (t.includes("mine") || t.includes("impossible") || t.includes("quiz") || t.includes("wordle")) mode = "mines";
    else if (t.includes("pong") || t.includes("tennis") || t.includes("ball") || t.includes("basket") || t.includes("soccer") || t.includes("hockey") || t.includes("breakout")) mode = "breakout";
    else if (t.includes("drift") || t.includes("drive") || t.includes("car") || t.includes("moto") || t.includes("road") || t.includes("race") || t.includes("kart") || t.includes("truck") || cat === "Driving") mode = "driver";
    else if (t.includes("shooter") || t.includes("sniper") || t.includes("doom") || t.includes("quake") || t.includes("krunker") || t.includes("1v1") || t.includes("gun") || t.includes("tank") || t.includes("zombie") || t.includes("superhot") || t.includes("ultrakill")) mode = "shooter";

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
        *{box-sizing:border-box;margin:0;padding:0;user-select:none}
        body{background:#070d09;color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
        canvas{background:#0f1912;border:2px solid #263b2c;border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.7);max-width:96vw;max-height:82vh}
        .hud{display:flex;gap:20px;margin-bottom:10px;font-weight:800;font-size:15px;color:#4ade80}
        .hint{margin-top:8px;font-size:12px;color:#8ca193}
    </style></head><body>
    <div class="hud"><span id="g-name">${title.replace(/</g, "&lt;")}</span><span id="g-score">Score: 0</span><span id="g-best">Best: 0</span></div>
    <canvas id="c" width="720" height="440"></canvas>
    <div class="hint" id="g-hint">Controls: Arrow Keys / WASD / Space / Click</div>
    <script>
    const c = document.getElementById("c"), ctx = c.getContext("2d");
    const scoreEl = document.getElementById("g-score"), bestEl = document.getElementById("g-best"), hintEl = document.getElementById("g-hint");
    let score = 0, best = Number(localStorage.getItem("moss_best_${mode}") || 0), over = false, keys = {};
    bestEl.textContent = "Best: " + best;
    function addScore(n){ score += n; if(score > best){ best = score; localStorage.setItem("moss_best_${mode}", best); } scoreEl.textContent = "Score: " + score; bestEl.textContent = "Best: " + best; }
    function resetScore(){ score = 0; over = false; scoreEl.textContent = "Score: 0"; }
    window.addEventListener("keydown", e => { keys[e.code] = true; if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)) e.preventDefault(); if(over && (e.code==="Space"||e.code==="Enter")) init(); });
    window.addEventListener("keyup", e => keys[e.code] = false);
    c.addEventListener("mousedown", e => { if(over) init(); });

    const MODE = "${mode}";
    let state = {};
    function init(){
        resetScore();
        if(MODE === "flappy"){
            hintEl.textContent = "Space / Up / Click to Flap";
            state = { y: 200, vy: 0, pipes: [{x: 500, gap: 150}, {x: 800, gap: 220}] };
        } else if(MODE === "snake"){
            hintEl.textContent = "Arrow Keys or WASD to Steer";
            state = { dir: {x:1,y:0}, body: [{x:10,y:10},{x:9,y:10},{x:8,y:10}], food: {x:18,y:10}, tick: 0 };
        } else if(MODE === "breakout"){
            hintEl.textContent = "Left/Right Arrows or Move Mouse";
            const bricks = [];
            for(let r=0;r<4;r++) for(let col=0;col<9;col++) bricks.push({x:35+col*74,y:40+r*26,w:66,h:18,alive:true});
            state = { px: 310, bx: 360, by: 300, vx: 4, vy: -4, bricks };
        } else if(MODE === "driver"){
            hintEl.textContent = "Left / Right Arrows or A / D to Dodge Traffic";
            state = { lane: 1, cars: [{lane:0,y:-100},{lane:2,y:-320}], speed: 6 };
        } else if(MODE === "shooter"){
            hintEl.textContent = "Click Targets Before They Vanish!";
            state = { targets: [{x:360,y:220,r:28}], timer: 0 };
        } else if(MODE === "2048"){
            hintEl.textContent = "Arrow Keys or WASD to Merge Tiles";
            const g = Array.from({length:4},()=>Array(4).fill(0));
            const spawn = ()=>{ const empty=[]; for(let r=0;r<4;r++)for(let col=0;col<4;col++)if(!g[r][col])empty.push([r,col]); if(empty.length){const[r,col]=empty[Math.floor(Math.random()*empty.length)];g[r][col]=Math.random()<0.9?2:4;} };
            spawn(); spawn(); state = { g, spawn };
        } else if(MODE === "mines"){
            hintEl.textContent = "Click Safe Tiles · Avoid Bombs!";
            const grid = Array.from({length:8},()=>Array.from({length:12},()=>({bomb:Math.random()<0.16,open:false})));
            state = { grid };
        } else {
            hintEl.textContent = "Space / Up / Click to Jump Obstacles";
            state = { y: 340, vy: 0, obs: [{x: 720, w: 28, h: 46}], speed: 6.5 };
        }
    }
    c.addEventListener("mousemove", e => {
        if(MODE === "breakout"){ const rect = c.getBoundingClientRect(); state.px = Math.max(0, Math.min(620, ((e.clientX - rect.left)/rect.width)*720 - 50)); }
    });
    c.addEventListener("click", e => {
        const rect = c.getBoundingClientRect();
        const mx = ((e.clientX - rect.left)/rect.width)*720, my = ((e.clientY - rect.top)/rect.height)*440;
        if(MODE === "flappy" && !over) state.vy = -7.5;
        if(MODE === "runner" && !over && state.y >= 338) state.vy = -13;
        if(MODE === "shooter" && !over){
            state.targets = state.targets.filter(t => {
                if(Math.hypot(mx - t.x, my - t.y) <= t.r + 6){ addScore(10); return false; }
                return true;
            });
            if(!state.targets.length) state.targets.push({x:60+Math.random()*600,y:60+Math.random()*320,r:26});
        }
        if(MODE === "mines" && !over){
            const col = Math.floor((mx - 60)/50), row = Math.floor((my - 20)/50);
            if(state.grid[row] && state.grid[row][col] && !state.grid[row][col].open){
                state.grid[row][col].open = true;
                if(state.grid[row][col].bomb) over = true; else addScore(5);
            }
        }
    });
    window.addEventListener("keydown", e => {
        if(over) return;
        if(MODE === "flappy" && (e.code==="Space"||e.code==="ArrowUp"||e.code==="KeyW")) state.vy = -7.5;
        if(MODE === "runner" && (e.code==="Space"||e.code==="ArrowUp"||e.code==="KeyW") && state.y >= 338) state.vy = -13;
        if(MODE === "snake"){
            if((e.code==="ArrowUp"||e.code==="KeyW") && state.dir.y!==1) state.dir={x:0,y:-1};
            if((e.code==="ArrowDown"||e.code==="KeyS") && state.dir.y!==-1) state.dir={x:0,y:1};
            if((e.code==="ArrowLeft"||e.code==="KeyA") && state.dir.x!==1) state.dir={x:-1,y:0};
            if((e.code==="ArrowRight"||e.code==="KeyD") && state.dir.x!==-1) state.dir={x:1,y:0};
        }
        if(MODE === "driver"){
            if(e.code==="ArrowLeft"||e.code==="KeyA") state.lane = Math.max(0, state.lane-1);
            if(e.code==="ArrowRight"||e.code==="KeyD") state.lane = Math.min(2, state.lane+1);
        }
        if(MODE === "2048" && ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyS","KeyA","KeyD"].includes(e.code)){
            const slide = row => { let a=row.filter(Boolean); for(let i=0;i<a.length-1;i++)if(a[i]===a[i+1]){a[i]*=2;addScore(a[i]);a[i+1]=0;} a=a.filter(Boolean); while(a.length<4)a.push(0); return a; };
            const g = state.g;
            if(e.code==="ArrowLeft"||e.code==="KeyA") for(let r=0;r<4;r++) g[r]=slide(g[r]);
            if(e.code==="ArrowRight"||e.code==="KeyD") for(let r=0;r<4;r++) g[r]=slide([...g[r]].reverse()).reverse();
            if(e.code==="ArrowUp"||e.code==="KeyW") for(let col=0;col<4;col++){ const s=slide([g[0][col],g[1][col],g[2][col],g[3][col]]); for(let r=0;r<4;r++)g[r][col]=s[r]; }
            if(e.code==="ArrowDown"||e.code==="KeyS") for(let col=0;col<4;col++){ const s=slide([g[3][col],g[2][col],g[1][col],g[0][col]]).reverse(); for(let r=0;r<4;r++)g[r][col]=s[r]; }
            state.spawn();
        }
    });

    function loop(){
        ctx.clearRect(0,0,720,440);
        if(MODE === "flappy"){
            if(!over){
                state.vy += 0.42; state.y += state.vy;
                if(state.y < 10 || state.y > 425) over = true;
                for(const p of state.pipes){
                    p.x -= 3.5;
                    if(p.x < -50){ p.x = 740; p.gap = 100 + Math.random()*220; addScore(1); }
                    if(p.x < 145 && p.x + 50 > 105 && (state.y - 14 < p.gap - 65 || state.y + 14 > p.gap + 65)) over = true;
                }
            }
            ctx.fillStyle = "#22c55e";
            for(const p of state.pipes){ ctx.fillRect(p.x,0,50,p.gap-65); ctx.fillRect(p.x,p.gap+65,50,440); }
            ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(125, state.y, 15, 0, Math.PI*2); ctx.fill();
        } else if(MODE === "snake"){
            if(!over && ++state.tick % 6 === 0){
                const head = {x: state.body[0].x + state.dir.x, y: state.body[0].y + state.dir.y};
                if(head.x<0||head.x>=36||head.y<0||head.y>=22||state.body.some(b=>b.x===head.x&&b.y===head.y)) over = true;
                else {
                    state.body.unshift(head);
                    if(head.x===state.food.x && head.y===state.food.y){ addScore(10); state.food={x:Math.floor(Math.random()*36),y:Math.floor(Math.random()*22)}; }
                    else state.body.pop();
                }
            }
            ctx.fillStyle = "#ef4444"; ctx.fillRect(state.food.x*20+2, state.food.y*20+2, 16, 16);
            ctx.fillStyle = "#4ade80"; state.body.forEach(b => ctx.fillRect(b.x*20+1, b.y*20+1, 18, 18));
        } else if(MODE === "breakout"){
            if(!over){
                if(keys["ArrowLeft"]||keys["KeyA"]) state.px = Math.max(0, state.px-7);
                if(keys["ArrowRight"]||keys["KeyD"]) state.px = Math.min(620, state.px+7);
                state.bx += state.vx; state.by += state.vy;
                if(state.bx<8||state.bx>712) state.vx *= -1;
                if(state.by<8) state.vy *= -1;
                if(state.by>400 && state.bx>state.px && state.bx<state.px+100){ state.vy = -Math.abs(state.vy); }
                if(state.by>440) over = true;
                for(const b of state.bricks) if(b.alive && state.bx>b.x && state.bx<b.x+b.w && state.by>b.y && state.by<b.y+b.h){ b.alive=false; state.vy*=-1; addScore(10); }
            }
            ctx.fillStyle = "#38bdf8"; for(const b of state.bricks) if(b.alive) ctx.fillRect(b.x,b.y,b.w,b.h);
            ctx.fillStyle = "#4ade80"; ctx.fillRect(state.px, 410, 100, 12);
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(state.bx, state.by, 8, 0, Math.PI*2); ctx.fill();
        } else if(MODE === "driver"){
            const lanes =;
            ctx.fillStyle = "#1e293b"; ctx.fillRect(190, 0, 340, 440);
            if(!over){
                state.speed = 6 + score*0.05;
                for(const car of state.cars){
                    car.y += state.speed;
                    if(car.y > 460){ car.y = -80; car.lane = Math.floor(Math.random()*3); addScore(5); }
                    if(car.lane === state.lane && car.y + 60 > 340 && car.y < 405) over = true;
                }
            }
            ctx.fillStyle = "#ef4444"; for(const car of state.cars) ctx.fillRect(lanes[car.lane], car.y, 40, 65);
            ctx.fillStyle = "#4ade80"; ctx.fillRect(lanes[state.lane], 340, 40, 65);
        } else if(MODE === "shooter"){
            if(!over && ++state.timer % 55 === 0){
                if(state.targets.length < 4) state.targets.push({x:60+Math.random()*600,y:60+Math.random()*320,r:26});
                else over = true;
            }
            for(const t of state.targets){ ctx.fillStyle="#ef4444"; ctx.beginPath(); ctx.arc(t.x,t.y,t.r,0,Math.PI*2); ctx.fill(); ctx.fillStyle="#fff"; ctx.beginPath(); ctx.arc(t.x,t.y,t.r*0.45,0,Math.PI*2); ctx.fill(); }
        } else if(MODE === "2048"){
            ctx.font = "bold 26px Inter,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            for(let r=0;r<4;r++) for(let col=0;col<4;col++){
                const v = state.g[r][col];
                ctx.fillStyle = v ? "#166534" : "#16241b";
                ctx.fillRect(185+col*90, 45+r*90, 80, 80);
                if(v){ ctx.fillStyle="#fff"; ctx.fillText(v, 225+col*90, 85+r*90); }
            }
        } else if(MODE === "mines"){
            for(let r=0;r<8;r++) for(let col=0;col<12;col++){
                const cell = state.grid[r][col];
                ctx.fillStyle = cell.open ? (cell.bomb ? "#ef4444" : "#15803d") : "#1e3024";
                ctx.fillRect(62+col*50, 22+r*50, 46, 46);
            }
        } else {
            ctx.fillStyle = "#263b2c"; ctx.fillRect(0, 385, 720, 55);
            if(!over){
                state.vy += 0.65; state.y = Math.min(340, state.y + state.vy);
                state.speed = 6.5 + score*0.04;
                for(const o of state.obs){
                    o.x -= state.speed;
                    if(o.x < -40){ o.x = 740 + Math.random()*220; addScore(5); }
                    if(o.x < 140 && o.x + o.w > 105 && state.y + 45 > 385 - o.h) over = true;
                }
            }
            ctx.fillStyle = "#ef4444"; for(const o of state.obs) ctx.fillRect(o.x, 385 - o.h, o.w, o.h);
            ctx.fillStyle = "#4ade80"; ctx.fillRect(105, state.y, 36, 45);
        }
        if(over){
            ctx.fillStyle = "rgba(0,0,0,0.72)"; ctx.fillRect(0,0,720,440);
            ctx.fillStyle = "#fff"; ctx.font = "900 32px Inter,sans-serif"; ctx.textAlign = "center";
            ctx.fillText("GAME OVER · Score: " + score, 360, 200);
            ctx.font = "600 16px Inter,sans-serif"; ctx.fillStyle = "#4ade80";
            ctx.fillText("Press SPACE or Click to Play Again", 360, 245);
        }
        requestAnimationFrame(loop);
    }
    init(); loop();
    <\/script></body></html>`;
    frame.removeAttribute("src");
    frame.srcdoc = html;
}

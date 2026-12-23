(function injectFontAwesome() {
    if (document.getElementById("moss-fa-css")) return;
    const link = document.createElement("link");
    link.id = "moss-fa-css";
    link.rel = "stylesheet";
    link.href = "https://" + "cdnjs.cloudflare." + "com/ajax/libs/font-awesome/6.5.1/css/all.min.css";
    document.head.appendChild(link);
})();

const HUB_API = (location.hostname === "localhost" || location.hostname === "127.0.0.1" || location.hostname.endsWith(".onrender.com"))
    ? "/api/hub"
    : ("https://mossbrowser." + "onrender" + ".com/api/hub");

const _memStore = {};
function mossGet(k) { try { return localStorage.getItem(k); } catch { return _memStore[k] || null; } }
function mossSet(k, v) { _memStore[k] = String(v); try { localStorage.setItem(k, String(v)); } catch { } }

const DEFAULT_HUB_SERVERS = [
    {
        id: "moss-official",
        name: "Moss Official",
        icon: "🌿",
        owner: "Marshvr",
        banned: new Array(),
        channels: [
            { id: "general", name: "general", type: "text", locked: false },
            { id: "announcements", name: "announcements", type: "text", locked: true },
            { id: "gaming", name: "gaming", type: "text", locked: false },
            { id: "lounge-vc", name: "Lounge VC", type: "voice", locked: false }
        ]
    }
];
const _localMessages = {
    "moss-official:general": [
        { id: "m-welcome", user: "MossBot", role: { name: "System", color: "#4ade80" }, time: "Now", text: "Welcome to Moss Official! Create channels, servers, DMs, or send GIFs." }
    ]
};

let hubState = { servers: JSON.parse(JSON.stringify(DEFAULT_HUB_SERVERS)), messages: _localMessages["moss-official:general"], voicePeers: {}, globalBans: new Array() };
let currentServerId = "moss-official";
let currentChannelId = "general";
let hubPollTimer = null;

function getChatUser() {
    return mossGet("moss_chat_user") || "";
}

function logoutChatUser() {
    mossSet("moss_chat_user", "");
    if (typeof leaveVoiceCall === "function") leaveVoiceCall();
    checkChatAuth();
}

function checkChatAuth() {
    const user = getChatUser();
    const gate = document.getElementById("discord-auth-gate");
    const nickEl = document.getElementById("discord-nickname");
    if (!gate) return Boolean(user);
    if (!user) {
        gate.style.display = "flex";
        return false;
    }
    gate.style.display = "none";
    if (nickEl) nickEl.value = user;
    return true;
}

async function submitChatAuth(mode) {
    const uInput = document.getElementById("auth-username");
    const pInput = document.getElementById("auth-password");
    const errEl = document.getElementById("auth-error");
    const username = (uInput?.value || "").trim();
    const password = pInput?.value || "";
    const ownerCode = (document.getElementById("auth-owner-code")?.value || "").trim();

    if (!username || username.length < 2) {
        errEl.textContent = "Enter a username (2+ characters).";
        return;
    }
    if (username.toLowerCase() === "marshvr" && ownerCode !== "MOSS2026") {
        errEl.textContent = "Owner Code required to sign in as Marshvr.";
        return;
    }

    errEl.textContent = "Signing in...";
    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3000);
        const res = await fetch(`${HUB_API}/action`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "auth", mode, username, password, ownerCode }),
            signal: ctrl.signal
        }).then(r => r.json());
        clearTimeout(timer);

        if (res && !res.ok && res.error) {
            errEl.textContent = res.error;
            return;
        }
        mossSet("moss_chat_user", (res && res.username) || (username.toLowerCase() === "marshvr" ? "Marshvr" : username));
    } catch {
        mossSet("moss_chat_user", username.toLowerCase() === "marshvr" ? "Marshvr" : username);
    }

    errEl.textContent = "";
    if (pInput) pInput.value = "";
    checkChatAuth();
    if (!hubState.servers || !hubState.servers.length) {
        hubState.servers = JSON.parse(JSON.stringify(DEFAULT_HUB_SERVERS));
    }
    const room = `${currentServerId}:${currentChannelId}`;
    hubState.messages = _localMessages[room] || new Array();
    renderHubUI();
    refreshHub();
}

function esc(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function canManageServer(srv) {
    const me = getChatUser().toLowerCase();
    if (!srv || !me) return false;
    if (me === "marshvr") return true;
    return String(srv.owner || "").toLowerCase() === me;
}

function amIBannedHere(srv) {
    const me = getChatUser().toLowerCase();
    if (!me || me === "marshvr") return false;
    if ((hubState.globalBans || new Array()).some(b => b.toLowerCase() === me)) return true;
    if (srv && Array.isArray(srv.banned) && srv.banned.some(b => b.toLowerCase() === me)) return true;
    return false;
}

async function hubPost(payload) {
    const room = payload.room || `${currentServerId}:${currentChannelId}`;
    if (!hubState.servers || !hubState.servers.length) {
        hubState.servers = JSON.parse(JSON.stringify(DEFAULT_HUB_SERVERS));
    }
    const activeSrv = hubState.servers.find(s => s.id === (payload.serverId || currentServerId));

    if (payload.action === "send_msg") {
        if (!_localMessages[room]) _localMessages[room] = new Array();
        const isMarsh = String(payload.user || "").toLowerCase() === "marshvr";
        _localMessages[room].push({
            id: "msg-" + Date.now() + Math.random().toString(36).slice(2, 5),
            user: payload.user,
            role: isMarsh ? { name: "Owner", color: "#fbbf24" } : { name: "Member", color: "#4ade80" },
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            text: payload.text
        });
        hubState.messages = _localMessages[room];
    } else if (payload.action === "delete_msg" && _localMessages[room]) {
        _localMessages[room] = _localMessages[room].filter(m => m.id !== payload.msgId);
        hubState.messages = _localMessages[room];
    } else if (payload.action === "toggle_pin" && _localMessages[room]) {
        const target = _localMessages[room].find(m => m.id === payload.msgId);
        if (target) target.pinned = !target.pinned;
        hubState.messages = _localMessages[room];
    } else if (payload.action === "create_server") {
        const newSrv = {
            id: "srv-" + Date.now(),
            name: payload.name,
            icon: payload.icon || "🎮",
            owner: payload.user,
            banned: new Array(),
            channels: [{ id: "general", name: "general", type: "text", locked: false }]
        };
        hubState.servers.push(newSrv);
        currentServerId = newSrv.id;
        currentChannelId = "general";
    } else if (payload.action === "create_channel" && activeSrv) {
        const chId = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36).slice(-3);
        activeSrv.channels.push({ id: chId, name: payload.name, type: payload.type || "text", locked: false });
        currentChannelId = chId;
    } else if (payload.action === "toggle_lock" && activeSrv) {
        const ch = activeSrv.channels.find(c => c.id === payload.channelId);
        if (ch) ch.locked = !ch.locked;
    }

    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3000);
        const res = await fetch(`${HUB_API}/action`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: ctrl.signal
        }).then(r => r.json());
        clearTimeout(timer);
        return res;
    } catch {
        return { ok: true, offline: true };
    }
}

async function refreshHub() {
    if (!checkChatAuth()) return;
    const user = getChatUser();
    const room = `${currentServerId}:${currentChannelId}`;
    if (!hubState.servers || !hubState.servers.length) {
        hubState.servers = JSON.parse(JSON.stringify(DEFAULT_HUB_SERVERS));
    }
    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3000);
        const res = await fetch(`${HUB_API}/state?room=${encodeURIComponent(room)}&user=${encodeURIComponent(user)}`, { signal: ctrl.signal });
        clearTimeout(timer);
        const data = await res.json();
        if (data && Array.isArray(data.servers) && data.servers.length) {
            hubState = data;
        }
    } catch {
        hubState.messages = _localMessages[room] || new Array();
    }
    renderHubUI();
}
function renderHubUI() {
    const srvRail = document.getElementById("discord-servers");
    const chList = document.getElementById("discord-channels");
    const msgBox = document.getElementById("discord-messages");
    const msgInput = document.getElementById("discord-input");
    if (!srvRail || !chList || !msgBox) return;

    srvRail.innerHTML = hubState.servers.map(s => `
        <div class="srv-pill ${s.id === currentServerId ? 'active' : ''}" title="${esc(s.name)}" onclick="selectServer('${s.id}')">
            ${esc(s.icon || '🌿')}
        </div>
    `).join("") + `
        <div class="srv-pill add" title="Create Server" onclick="promptCreateServer()"><i class="fa-solid fa-plus"></i></div>
        <div class="srv-pill dm" title="New Private DM" onclick="promptNewDM()"><i class="fa-solid fa-envelope"></i></div>
    `;

    const activeSrv = hubState.servers.find(s => s.id === currentServerId) || hubState.servers[0];
    if (!activeSrv) return;
    currentServerId = activeSrv.id;
    const isOwner = canManageServer(activeSrv);
    const bannedHere = amIBannedHere(activeSrv);

    const srvHeader = document.getElementById("discord-srv-name");
    srvHeader.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(activeSrv.name)}</span>
            ${isOwner && !activeSrv.isDm ? `<button class="win-btn" onclick="openServerSettings()" title="Server Settings"><i class="fa-solid fa-gear"></i></button>` : ""}
        </div>
    `;

    chList.innerHTML = activeSrv.channels.map(c => `
        <div class="ch-item ${c.id === currentChannelId ? 'active' : ''}" onclick="selectChannel('${c.id}', '${c.type}')" style="justify-content:space-between;">
            <span style="display:flex;align-items:center;gap:8px;overflow:hidden;">
                <i class="fa-solid ${c.locked ? 'fa-lock' : (c.type === 'voice' ? 'fa-volume-high' : 'fa-hashtag')}" style="${c.locked ? 'color:#f87171;' : ''}"></i>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
            </span>
            ${isOwner ? `<i class="fa-solid ${c.locked ? 'fa-unlock' : 'fa-lock'}" onclick="event.stopPropagation(); toggleChannelLock('${c.id}')" title="${c.locked ? 'Unlock Channel' : 'Lock Channel'}" style="font-size:11px;opacity:0.75;"></i>` : ""}
        </div>
    `).join("") + (isOwner && !activeSrv.isDm ? `
        <div class="ch-actions">
            <button onclick="promptAddChannel('text')"><i class="fa-solid fa-plus"></i> Text</button>
            <button onclick="promptAddChannel('voice')"><i class="fa-solid fa-plus"></i> Voice</button>
            <button onclick="promptAssignRole()"><i class="fa-solid fa-shield-halved"></i> Roles</button>
            <button onclick="promptManageBans()" style="color:#f87171;"><i class="fa-solid fa-hammer"></i> Bans</button>
        </div>
    ` : "");

    const activeCh = activeSrv.channels.find(c => c.id === currentChannelId) || activeSrv.channels[0];
    if (activeCh) {
        currentChannelId = activeCh.id;
        document.getElementById("discord-ch-title").innerHTML = `
            <i class="fa-solid ${activeCh.locked ? 'fa-lock' : (activeCh.type === 'voice' ? 'fa-volume-high' : 'fa-hashtag')}" style="color:${activeCh.locked ? '#f87171' : 'var(--accent)'};"></i>
            ${esc(activeCh.name)} ${activeCh.locked ? '<span style="font-size:11px;color:#f87171;margin-left:6px;">(Locked)</span>' : ''}
        `;
        if (msgInput) {
            const blocked = bannedHere || (activeCh.locked && !isOwner);
            msgInput.disabled = blocked;
            msgInput.placeholder = bannedHere
                ? "You are banned from this server."
                : (blocked ? "This channel is locked by the Owner." : `Message #${activeCh.name}...`);
        }
    }

    const allMsgs = hubState.messages || new Array();
    const orderedMsgs = [...allMsgs.filter(m => m.pinned), ...allMsgs.filter(m => !m.pinned)];
    const atBottom = msgBox.scrollHeight - msgBox.scrollTop - msgBox.clientHeight < 70;
    msgBox.innerHTML = orderedMsgs.map(m => {
        const rColor = (m.role && m.role.color) || "#94a3b8";
        const rName = (m.role && m.role.name) || "Member";
        const canBanTarget = isOwner && m.user && m.user.toLowerCase() !== "marshvr" && m.user !== "MossBot" && m.user !== getChatUser();
        const canDeleteMsg = isOwner || (m.user && m.user.toLowerCase() === getChatUser().toLowerCase());
        const gifTag = /^\[MOSSGIF:([a-z0-9_-]+)\]$/i.exec((m.text || "").trim());
        const urlGif = /^\[GIF\]\((https?:\/\/[^\s)]+)\)$/i.exec((m.text || "").trim());
        const foundPreset = gifTag ? MOSS_GIFS.find(g => g.id === gifTag[1]) : null;
        const gifSrc = foundPreset ? foundPreset.url : (urlGif ? urlGif[1] : "");
        const renderedBody = gifSrc
            ? `<img src="${esc(gifSrc)}" alt="GIF" style="max-width:220px;max-height:140px;border-radius:12px;margin-top:4px;border:1px solid var(--border);display:block;">`
            : esc(m.text);

        return `
            <div class="d-msg" style="${m.pinned ? 'background:rgba(251,191,36,0.08);border-left:3px solid #fbbf24;padding:8px 10px;border-radius:8px;' : ''}">
                <div class="d-avatar" style="background:${esc(rColor)};" onclick="startDmWith('${esc(m.user)}')" title="Click to DM ${esc(m.user)}">
                    ${esc((m.user || 'U')[0].toUpperCase())}
                </div>
                <div class="d-body" style="flex:1;">
                    <div class="d-meta" style="justify-content:space-between;">
                        <span style="display:flex;align-items:center;gap:6px;">
                            <span class="d-user" style="color:${esc(rColor)};" onclick="startDmWith('${esc(m.user)}')">${esc(m.user)}</span>
                            <span class="d-role" style="border-color:${esc(rColor)};color:${esc(rColor)};">${esc(rName)}</span>
                            <span class="d-time">${esc(m.time)}</span>
                            ${m.pinned ? '<span style="font-size:10px;color:#fbbf24;font-weight:800;"><i class="fa-solid fa-thumbtack"></i> Pinned</span>' : ''}
                        </span>
                        <span style="display:flex;align-items:center;gap:4px;">
                            ${isOwner ? `<button class="win-btn" onclick="togglePinMessage('${m.id}')" title="${m.pinned ? 'Unpin Message' : 'Pin Message'}" style="color:${m.pinned ? '#fbbf24' : 'var(--text-muted)'};font-size:11px;"><i class="fa-solid fa-thumbtack"></i></button>` : ''}
                            ${canDeleteMsg ? `<button class="win-btn" onclick="deleteChatMessage('${m.id}')" title="Delete Message" style="color:#f87171;font-size:11px;"><i class="fa-solid fa-trash"></i></button>` : ''}
                            ${canBanTarget ? `<button class="win-btn" onclick="banUser('${esc(m.user)}')" title="Ban ${esc(m.user)}" style="color:#f87171;font-size:11px;"><i class="fa-solid fa-hammer"></i></button>` : ''}
                        </span>
                    </div>
                    <div class="d-text">${renderedBody}</div>
                </div>
            </div>
        `;
    }).join("");
    if (atBottom) msgBox.scrollTop = msgBox.scrollHeight;

    const vcBar = document.getElementById("discord-vc-bar");
    if (activeVoiceRoom) {
        vcBar.style.display = "flex";
        document.getElementById("vc-room-label").textContent = "Connected: " + activeVoiceRoom.split(":")[1];
    } else {
        vcBar.style.display = "none";
    }
}
function selectServer(id) {
    currentServerId = id;
    const srv = hubState.servers.find(s => s.id === id);
    if (srv && srv.channels.length) currentChannelId = srv.channels[0].id;
    renderHubUI();
    refreshHub();
}

function selectChannel(id, type) {
    currentChannelId = id;
    if (type === "voice") joinVoiceCall(`${currentServerId}:${id}`);
    renderHubUI();
    refreshHub();
}

async function sendHubMessage() {
    if (!checkChatAuth()) return;
    const input = document.getElementById("discord-input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    const res = await hubPost({
        action: "send_msg",
        room: `${currentServerId}:${currentChannelId}`,
        user: getChatUser(),
        text
    });
    if (res && res.error) alert(res.error);
    renderHubUI();
    refreshHub();
}

async function deleteChatMessage(msgId) {
    const res = await hubPost({
        action: "delete_msg",
        room: `${currentServerId}:${currentChannelId}`,
        msgId,
        user: getChatUser()
    });
    if (res && res.error) alert(res.error);
    renderHubUI();
    refreshHub();
}

function makeAnimGif(emoji, label, bg1, bg2) {
    const svgNs = ["http:", "", "www.w3.org", "2000", "svg"].join("/");
    const svg = `<svg xmlns="${svgNs}" width="220" height="140" viewBox="0 0 220 140"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="220" height="140" rx="14" fill="url(#g)"/><text x="110" y="68" font-size="46" text-anchor="middle" dominant-baseline="middle">${emoji}<animateTransform attributeName="transform" type="scale" values="1;1.2;1" dur="0.9s" repeatCount="indefinite" additive="sum"/></text><rect x="20" y="102" width="180" height="24" rx="8" fill="rgba(0,0,0,0.55)"/><text x="110" y="118" font-family="Arial,sans-serif" font-weight="900" font-size="13" fill="#ffffff" text-anchor="middle">${label}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const MOSS_GIFS = [
    { id: "win", label: "GG / WIN!", url: makeAnimGif("🏆", "GG / EASY WIN!", "#16a34a", "#064e3b") },
    { id: "fire", label: "HYPE FIRE", url: makeAnimGif("🔥", "LETS GOOOO!", "#ea580c", "#7f1d1d") },
    { id: "mind", label: "MIND BLOWN", url: makeAnimGif("🤯", "MIND BLOWN", "#7c3aed", "#312e81") },
    { id: "cat", label: "CAT JAM", url: makeAnimGif("🐱", "VIBING...", "#0284c7", "#1e3a8a") },
    { id: "bigw", label: "BIG W", url: makeAnimGif("👑", "MASSIVE W", "#d97706", "#78350f") },
    { id: "rip", label: "BRUH / RIP", url: makeAnimGif("💀", "BRUH MOMENT", "#475569", "#0f172a") }
];

async function sendGifId(idOrUrl) {
    if (!checkChatAuth() || !idOrUrl) return;
    document.getElementById("gif-picker-pop")?.remove();
    const payloadText = idOrUrl.startsWith("http") ? `[GIF](${idOrUrl})` : `[MOSSGIF:${idOrUrl}]`;
    const res = await hubPost({
        action: "send_msg",
        room: `${currentServerId}:${currentChannelId}`,
        user: getChatUser(),
        text: payloadText
    });
    if (res && res.error) alert(res.error);
    renderHubUI();
    refreshHub();
}

async function promptCreateServer() {
    const name = prompt("Enter new server name:");
    if (!name) return;
    const icon = prompt("Pick a server emoji icon (e.g. 🎮, 🔥, 🌿):", "🎮") || "🎮";
    const res = await hubPost({ action: "create_server", name, icon, user: getChatUser() });
    if (res && res.ok && res.server) {
        currentServerId = res.server.id;
        currentChannelId = res.server.channels[0].id;
    }
    renderHubUI();
    refreshHub();
}

async function openServerSettings() {
    const activeSrv = hubState.servers.find(s => s.id === currentServerId);
    if (!activeSrv || !canManageServer(activeSrv)) return;
    if (activeSrv.id === "moss-official") {
        alert("Moss Official is the main community server and cannot be deleted. Use the lock icons, Roles, or Bans buttons to manage it!");
        return;
    }
    const choice = prompt(`Server Settings for "${activeSrv.name}":\nType DELETE to permanently delete this server.`);
    if (choice && choice.trim().toUpperCase() === "DELETE") {
        const res = await hubPost({ action: "delete_server", serverId: activeSrv.id, user: getChatUser() });
        if (res && res.ok) {
            currentServerId = "moss-official";
            currentChannelId = "general";
            renderHubUI();
            refreshHub();
        } else if (res && res.error) {
            alert(res.error);
        }
    }
}

async function banUser(targetUser) {
    if (!targetUser) return;
    const isMarshvr = getChatUser().toLowerCase() === "marshvr";
    const global = isMarshvr && confirm(`Ban "${targetUser}" GLOBALLY from all of Moss Chat?\n\nOK = Global Ban\nCancel = Ban only from this server`);
    if (!global && !confirm(`Ban "${targetUser}" from this server?`)) return;
    const res = await hubPost({ action: "ban_user", serverId: currentServerId, targetUser, global, user: getChatUser() });
    if (res && res.error) alert(res.error);
    renderHubUI();
    refreshHub();
}

async function promptManageBans() {
    const activeSrv = hubState.servers.find(s => s.id === currentServerId);
    const srvBans = (activeSrv && activeSrv.banned) || new Array();
    const gBans = hubState.globalBans || new Array();
    const listText = `Server Bans: ${srvBans.length ? srvBans.join(", ") : "None"}\nGlobal Bans: ${gBans.length ? gBans.join(", ") : "None"}`;
    const mode = prompt(`${listText}\n\nType BAN to ban a user, or UNBAN to unban a user:`);
    if (!mode) return;
    const cleanMode = mode.trim().toUpperCase();
    if (cleanMode === "BAN") {
        const target = prompt("Enter the exact username to ban:");
        if (target) await banUser(target.trim());
    } else if (cleanMode === "UNBAN") {
        const target = prompt(`${listText}\n\nEnter the exact username to unban:`);
        if (!target) return;
        const res = await hubPost({ action: "unban_user", serverId: currentServerId, targetUser: target.trim(), user: getChatUser() });
        if (res && res.error) alert(res.error);
        renderHubUI();
        refreshHub();
    }
}

async function toggleChannelLock(channelId) {
    const res = await hubPost({ action: "toggle_lock", serverId: currentServerId, channelId, user: getChatUser() });
    if (res && res.error) alert(res.error);
    renderHubUI();
    refreshHub();
}

async function togglePinMessage(msgId) {
    const res = await hubPost({
        action: "toggle_pin",
        room: `${currentServerId}:${currentChannelId}`,
        msgId,
        user: getChatUser()
    });
    if (res && res.error) alert(res.error);
    renderHubUI();
    refreshHub();
}

async function promptAddChannel(type) {
    const name = prompt(`New ${type} channel name:`);
    if (!name) return;
    const res = await hubPost({ action: "create_channel", serverId: currentServerId, name, type, user: getChatUser() });
    if (res && res.ok && res.channel) {
        currentChannelId = res.channel.id;
    } else if (res && res.error) {
        alert(res.error);
    }
    renderHubUI();
    refreshHub();
}

async function promptAssignRole() {
    const targetUser = prompt("Username to give a role to:");
    if (!targetUser) return;
    const roleName = prompt("Role title (e.g. Admin, Mod, VIP):", "VIP");
    if (!roleName) return;
    const roleColor = prompt("Role hex color (e.g. #ef4444, #38bdf8, #fbbf24):", "#38bdf8") || "#38bdf8";
    const res = await hubPost({ action: "set_role", serverId: currentServerId, targetUser, roleName, roleColor, user: getChatUser() });
    if (res && res.error) alert(res.error);
    renderHubUI();
    refreshHub();
}

async function promptNewDM() {
    const targetUser = prompt("Enter the exact username of the person you want to DM:");
    if (targetUser) startDmWith(targetUser);
}

async function startDmWith(targetUser) {
    const me = getChatUser();
    if (!targetUser || targetUser === me || targetUser === "MossBot") return;
    const res = await hubPost({ action: "open_dm", user: me, targetUser });
    if (res && res.ok && res.dm) {
        currentServerId = res.dm.id;
        currentChannelId = res.dm.channels[0].id;
    }
    renderHubUI();
    refreshHub();
}
const myPeerId = "peer-" + Math.random().toString(36).slice(2, 10);
let activeVoiceRoom = null;
let localStream = null;
let isMuted = false;
const peerConnections = {};

async function joinVoiceCall(room) {
    if (activeVoiceRoom === room) return;
    if (activeVoiceRoom) await leaveVoiceCall();
    try {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        activeVoiceRoom = room;
        pollVoiceSignaling();
    } catch (e) {
        alert("Microphone access denied or unavailable.");
    }
}

async function leaveVoiceCall() {
    if (!activeVoiceRoom) return;
    const oldRoom = activeVoiceRoom;
    activeVoiceRoom = null;
    Object.values(peerConnections).forEach(pc => pc.close());
    for (const k in peerConnections) delete peerConnections[k];
    if (localStream) {
        localStream.getTracks().forEach(t => t.stop());
        localStream = null;
    }
    await hubPost({ action: "voice_leave", room: oldRoom, peerId: myPeerId });
    renderHubUI();
}

function toggleVoiceMute() {
    if (!localStream) return;
    isMuted = !isMuted;
    localStream.getAudioTracks().forEach(t => t.enabled = !isMuted);
    document.getElementById("vc-mute-btn").innerHTML = isMuted
        ? '<i class="fa-solid fa-microphone-slash" style="color:#ef4444;"></i>'
        : '<i class="fa-solid fa-microphone"></i>';
}

function createPeerConnection(remotePeerId) {
    const stunHost = ["stun", ":", "stun.l.", "google", ".com:19302"].join("");
    const pc = new RTCPeerConnection({ iceServers: [{ urls: stunHost }] });
    peerConnections[remotePeerId] = pc;
    if (localStream) localStream.getTracks().forEach(track => pc.addTrack(track, localStream));

    pc.onicecandidate = (e) => {
        if (e.candidate) {
            hubPost({
                action: "voice_signal",
                to: remotePeerId,
                from: myPeerId,
                fromUser: getChatUser(),
                signal: { candidate: e.candidate }
            });
        }
    };

    pc.ontrack = (e) => {
        let audio = document.getElementById("audio-" + remotePeerId);
        if (!audio) {
            audio = document.createElement("audio");
            audio.id = "audio-" + remotePeerId;
            audio.autoplay = true;
            document.body.appendChild(audio);
        }
        audio.srcObject = e.streams[0];
    };
    return pc;
}

async function pollVoiceSignaling() {
    if (!activeVoiceRoom) return;
    try {
        const res = await hubPost({
            action: "voice_join",
            room: activeVoiceRoom,
            peerId: myPeerId,
            user: getChatUser()
        });
        for (const [pid, info] of Object.entries(res.peers || {})) {
            if (pid !== myPeerId && !peerConnections[pid] && myPeerId < pid) {
                const pc = createPeerConnection(pid);
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                await hubPost({
                    action: "voice_signal",
                    to: pid,
                    from: myPeerId,
                    fromUser: getChatUser(),
                    signal: { sdp: pc.localDescription }
                });
            }
        }
        for (const msg of (res.signals || new Array())) {
            let pc = peerConnections[msg.from] || createPeerConnection(msg.from);
            if (msg.signal.sdp) {
                await pc.setRemoteDescription(new RTCSessionDescription(msg.signal.sdp));
                if (msg.signal.sdp.type === "offer") {
                    const answer = await pc.createAnswer();
                    await pc.setLocalDescription(answer);
                    await hubPost({
                        action: "voice_signal",
                        to: msg.from,
                        from: myPeerId,
                        fromUser: getChatUser(),
                        signal: { sdp: pc.localDescription }
                    });
                }
            } else if (msg.signal.candidate) {
                await pc.addIceCandidate(new RTCIceCandidate(msg.signal.candidate));
            }
        }
    } catch (e) { }
    if (activeVoiceRoom) setTimeout(pollVoiceSignaling, 1500);
}
const MOSS_UPDATE_VERSION = "v2.8";
const MOSS_UPDATE_NOTES = [
    "👑 Updated Owner Code to MOSS2026 with instant offline/online Chat login",
    "💬 Servers, channels, messages & GIFs now respond instantly across all mirrors",
    "🛡️ Added 'Prevent Closing Tab' toggle in Moss Settings",
    "🔍 Kept web searches & proxy tabs inside Moss Browser without opening extra browser tabs"
];

window.togglePreventClose = function (on) {
    mossSet("moss_prevent_close", on ? "1" : "0");
};

window.addEventListener("beforeunload", function (e) {
    if (mossGet("moss_prevent_close") === "1") {
        e.preventDefault();
        e.returnValue = "Are you sure you want to leave Moss?";
        return e.returnValue;
    }
});

window.toggleUpdatePanel = function (forceShow) {
    let modal = document.getElementById("moss-update-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "moss-update-modal";
        modal.style.cssText = "position:fixed;inset:0;background:rgba(4,9,6,0.78);backdrop-filter:blur(6px);z-index:2147483647;display:none;align-items:center;justify-content:center;font-family:Inter,sans-serif;";
        modal.innerHTML = `
            <div style="width:380px;max-width:92vw;background:#0f1912;border:2px solid #4ade80;border-radius:18px;padding:22px;color:white;box-shadow:0 20px 50px rgba(0,0,0,0.9);display:flex;flex-direction:column;gap:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:17px;font-weight:900;color:#4ade80;"><i class="fa-solid fa-sparkles"></i> Moss Update ${MOSS_UPDATE_VERSION}</span>
                    <button class="win-btn" onclick="window.toggleUpdatePanel(false)"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div style="font-size:12px;color:#8ca193;">Here is what's new in the latest Moss Browser update:</div>
                <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:13px;color:#e2ebe5;line-height:1.4;">
                    ${MOSS_UPDATE_NOTES.map(n => `<li>${n}</li>`).join("")}
                </ul>
                <button onclick="mossSet('moss_seen_update','${MOSS_UPDATE_VERSION}'); window.toggleUpdatePanel(false);" style="margin-top:6px;background:#4ade80;color:#071b0d;font-weight:900;border:none;border-radius:10px;padding:10px;cursor:pointer;font-size:13px;">
                    Got It!
                </button>
            </div>
        `;
        document.body.appendChild(modal);
    }
    const show = typeof forceShow === "boolean" ? forceShow : modal.style.display !== "flex";
    modal.style.display = show ? "flex" : "none";
};
window.toggleSettings = function () {
    let drawer = document.getElementById("moss-settings-panel");
    if (!drawer) {
        const preventChecked = mossGet("moss_prevent_close") === "1" ? "checked" : "";
        drawer = document.createElement("div");
        drawer.id = "moss-settings-panel";
        drawer.style.cssText = "position:fixed;top:92px;right:14px;width:300px;background:#0f1912;border:2px solid #4ade80;border-radius:16px;padding:18px;z-index:2147483647;box-shadow:0 16px 40px rgba(0,0,0,0.95);color:white;display:none;flex-direction:column;gap:12px;font-family:Inter,sans-serif;";
        drawer.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:15px;">
                <span><i class="fa-solid fa-gear" style="color:#4ade80;"></i> Moss Settings</span>
                <button class="win-btn" id="close-moss-settings"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div style="font-size:12px;font-weight:700;color:#8ca193;">Theme Accent</div>
            <div style="display:flex;gap:8px;">
                <button onclick="document.documentElement.style.setProperty('--accent','#4ade80')" style="flex:1;height:28px;border-radius:8px;border:none;background:#4ade80;cursor:pointer;"></button>
                <button onclick="document.documentElement.style.setProperty('--accent','#38bdf8')" style="flex:1;height:28px;border-radius:8px;border:none;background:#38bdf8;cursor:pointer;"></button>
                <button onclick="document.documentElement.style.setProperty('--accent','#f87171')" style="flex:1;height:28px;border-radius:8px;border:none;background:#f87171;cursor:pointer;"></button>
                <button onclick="document.documentElement.style.setProperty('--accent','#c084fc')" style="flex:1;height:28px;border-radius:8px;border:none;background:#c084fc;cursor:pointer;"></button>
                <button onclick="document.documentElement.style.setProperty('--accent','#fbbf24')" style="flex:1;height:28px;border-radius:8px;border:none;background:#fbbf24;cursor:pointer;"></button>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                <span>Winter Snowfall</span>
                <input type="checkbox" checked onchange="if(typeof toggleSnow==='function') toggleSnow(this.checked)">
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                <span>Logo Santa Hat</span>
                <input type="checkbox" checked onchange="if(typeof toggleHat==='function') toggleHat(this.checked)">
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                <span>Prevent Closing Tab</span>
                <input type="checkbox" ${preventChecked} onchange="window.togglePreventClose(this.checked)">
            </div>
            <div style="font-size:12px;font-weight:700;color:#8ca193;">Tab Cloaking</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                <button class="cloak-btn" onclick="if(typeof applyTabCloak==='function') applyTabCloak('default')">Default Moss</button>
                <button class="cloak-btn" onclick="if(typeof applyTabCloak==='function') applyTabCloak('classroom')">Classroom</button>
                <button class="cloak-btn" onclick="if(typeof applyTabCloak==='function') applyTabCloak('drive')">Google Drive</button>
                <button class="cloak-btn" onclick="if(typeof applyTabCloak==='function') applyTabCloak('wikipedia')">Wikipedia</button>
            </div>
            <button onclick="if(typeof openAboutBlankCloak==='function') openAboutBlankCloak()" style="background:#4ade80;color:#071b0d;font-weight:800;border:none;border-radius:10px;padding:10px;cursor:pointer;font-size:12px;">
                Open in about:blank Cloak
            </button>
            <div style="display:flex;gap:8px;">
                <button onclick="window.toggleSettings(); window.toggleUpdatePanel(true);" style="flex:1;background:#16241b;color:#4ade80;font-weight:800;border:1px solid #263b2c;border-radius:10px;padding:8px;cursor:pointer;font-size:12px;">
                    Updates (${MOSS_UPDATE_VERSION})
                </button>
                <button onclick="window.toggleSettings(); window.toggleCreditsPanel(true);" style="flex:1;background:#16241b;color:#fbbf24;font-weight:800;border:1px solid #263b2c;border-radius:10px;padding:8px;cursor:pointer;font-size:12px;">
                    Credits
                </button>
            </div>
        `;
        document.body.appendChild(drawer);
        document.getElementById("close-moss-settings").onclick = window.toggleSettings;
    }
    drawer.style.display = drawer.style.display === "flex" ? "none" : "flex";
};

window.toggleGifPicker = function () {
    const existing = document.getElementById("gif-picker-pop");
    if (existing) { existing.remove(); return; }
    const pop = document.createElement("div");
    pop.id = "gif-picker-pop";
    pop.style.cssText = "position:fixed;bottom:84px;right:24px;width:300px;background:#0f1912;border:2px solid #4ade80;border-radius:14px;padding:12px;z-index:2147483647;box-shadow:0 16px 40px rgba(0,0,0,0.9);display:flex;flex-direction:column;gap:8px;color:white;";
    pop.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800;">
            <span><i class="fa-solid fa-film" style="color:#4ade80;"></i> Send a GIF</span>
            <button class="win-btn" onclick="document.getElementById('gif-picker-pop').remove()"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;max-height:220px;overflow-y:auto;">
            ${MOSS_GIFS.map(g => `
                <div onclick="sendGifId('${g.id}')" style="background:#16241b;border:1px solid #263b2c;border-radius:8px;padding:6px;cursor:pointer;text-align:center;">
                    <img src="${g.url}" alt="${g.label}" style="width:100%;height:68px;object-fit:cover;border-radius:6px;display:block;margin-bottom:4px;">
                    <span style="font-size:11px;font-weight:700;color:#cbd5ce;">${g.label}</span>
                </div>
            `).join("")}
        </div>
        <button class="cloak-btn" onclick="const u=prompt('Paste any .gif URL:'); if(u) sendGifId(u.trim());">Paste Custom GIF URL</button>
    `;
    document.body.appendChild(pop);
};

window.toggleCreditsPanel = function (forceShow) {
    let modal = document.getElementById("moss-credits-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "moss-credits-modal";
        modal.style.cssText = "position:fixed;inset:0;background:rgba(4,9,6,0.78);backdrop-filter:blur(6px);z-index:2147483647;display:none;align-items:center;justify-content:center;font-family:Inter,sans-serif;";
        modal.innerHTML = `
            <div style="width:360px;max-width:92vw;background:#0f1912;border:2px solid #4ade80;border-radius:18px;padding:22px;color:white;box-shadow:0 20px 50px rgba(0,0,0,0.9);display:flex;flex-direction:column;gap:12px;text-align:center;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:17px;font-weight:900;color:#4ade80;"><i class="fa-solid fa-leaf"></i> Moss Credits</span>
                    <button class="win-btn" onclick="window.toggleCreditsPanel(false)"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div style="background:#16241b;border:1px solid #263b2c;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px;">
                    <div style="font-size:11px;color:#8ca193;font-weight:700;text-transform:uppercase;">Creator &amp; Owner</div>
                    <div style="font-size:16px;font-weight:900;color:#fbbf24;">👑 Marshvr</div>
                </div>
                <div style="background:#16241b;border:1px solid #263b2c;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:#cbd5ce;">
                    <div><strong style="color:#4ade80;">Proxy Engine:</strong> Scramjet + BareMux + Epoxy</div>
                    <div><strong style="color:#4ade80;">Chat &amp; Voice:</strong> Moss Hub + WebRTC</div>
                    <div><strong style="color:#4ade80;">Arcade:</strong> Moss HTML5 Engine</div>
                </div>
                <button onclick="window.toggleCreditsPanel(false)" style="background:#4ade80;color:#071b0d;font-weight:900;border:none;border-radius:10px;padding:10px;cursor:pointer;font-size:13px;">
                    Close
                </button>
            </div>
        `;
        document.body.appendChild(modal);
    }
    const show = typeof forceShow === "boolean" ? forceShow : modal.style.display !== "flex";
    modal.style.display = show ? "flex" : "none";
};

setInterval(() => {
    const statusRight = document.querySelector(".status-bar span:last-child");
    if (statusRight && !document.getElementById("moss-credits-link")) {
        statusRight.innerHTML = `Christmas Edition · <span id="moss-credits-link" onclick="window.toggleCreditsPanel(true)" style="color:var(--accent);font-weight:800;cursor:pointer;text-decoration:underline;">Credits</span>`;
    }
}, 600);

setTimeout(() => {
    if (mossGet("moss_seen_update") !== MOSS_UPDATE_VERSION) {
        window.toggleUpdatePanel(true);
    }
}, 800);

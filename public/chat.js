const HUB_API = (location.hostname === "localhost" || location.hostname === "127.0.0.1" || location.hostname.endsWith(".trycloudflare.com") || location.hostname.endsWith(".onrender.com"))
    ? "/api/hub"
    : ("https://mossbrowser." + "onrender" + ".com/api/hub");

let hubState = { servers: [], messages: [], voicePeers: {} };
let currentServerId = "moss-official";
let currentChannelId = "general";
let hubPollTimer = null;

function getChatUser() {
    return localStorage.getItem("moss_chat_user") || "";
}

function logoutChatUser() {
    localStorage.removeItem("moss_chat_user");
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
    errEl.textContent = "Connecting...";
    try {
        const res = await hubPost({ action: "auth", mode, username, password, ownerCode });
        if (!res.ok) {
            errEl.textContent = res.error || "Login failed.";
            return;
        }
        localStorage.setItem("moss_chat_user", res.username);
        errEl.textContent = "";
        if (pInput) pInput.value = "";
        checkChatAuth();
        refreshHub();
    } catch {
        errEl.textContent = "Server waking up — try again in 5 seconds.";
    }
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

async function hubPost(payload) {
    const res = await fetch(`${HUB_API}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    return res.json();
}

async function refreshHub() {
    if (!checkChatAuth()) return;
    const user = getChatUser();
    const room = `${currentServerId}:${currentChannelId}`;
    try {
        const res = await fetch(`${HUB_API}/state?room=${encodeURIComponent(room)}&user=${encodeURIComponent(user)}`);
        hubState = await res.json();
        renderHubUI();
    } catch (e) { }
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
            const blocked = activeCh.locked && !isOwner;
            msgInput.disabled = blocked;
            msgInput.placeholder = blocked ? "This channel is locked by the Owner." : `Message #${activeCh.name}...`;
        }
    }

    const atBottom = msgBox.scrollHeight - msgBox.scrollTop - msgBox.clientHeight < 70;
    msgBox.innerHTML = (hubState.messages || []).map(m => {
        const rColor = (m.role && m.role.color) || "#94a3b8";
        const rName = (m.role && m.role.name) || "Member";
        return `
            <div class="d-msg">
                <div class="d-avatar" style="background:${esc(rColor)};" onclick="startDmWith('${esc(m.user)}')" title="Click to DM ${esc(m.user)}">
                    ${esc((m.user || 'U')[0].toUpperCase())}
                </div>
                <div class="d-body">
                    <div class="d-meta">
                        <span class="d-user" style="color:${esc(rColor)};" onclick="startDmWith('${esc(m.user)}')">${esc(m.user)}</span>
                        <span class="d-role" style="border-color:${esc(rColor)};color:${esc(rColor)};">${esc(rName)}</span>
                        <span class="d-time">${esc(m.time)}</span>
                    </div>
                    <div class="d-text">${esc(m.text)}</div>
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
    refreshHub();
}

function selectChannel(id, type) {
    currentChannelId = id;
    if (type === "voice") joinVoiceCall(`${currentServerId}:${id}`);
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
    refreshHub();
}

async function promptCreateServer() {
    const name = prompt("Enter new server name:");
    if (!name) return;
    const icon = prompt("Pick a server emoji icon (e.g. 🎮, 🔥, 🌿):", "🎮") || "🎮";
    const res = await hubPost({ action: "create_server", name, icon, user: getChatUser() });
    if (res.ok && res.server) {
        currentServerId = res.server.id;
        currentChannelId = res.server.channels[0].id;
        refreshHub();
    }
}

async function openServerSettings() {
    const activeSrv = hubState.servers.find(s => s.id === currentServerId);
    if (!activeSrv || !canManageServer(activeSrv)) return;
    if (activeSrv.id === "moss-official") {
        alert("Moss Official is the main community server and cannot be deleted. Use the lock icons next to channels or the Roles button to manage it!");
        return;
    }
    const choice = prompt(`Server Settings for "${activeSrv.name}":\nType DELETE to permanently delete this server.`);
    if (choice && choice.trim().toUpperCase() === "DELETE") {
        const res = await hubPost({ action: "delete_server", serverId: activeSrv.id, user: getChatUser() });
        if (res.ok) {
            currentServerId = "moss-official";
            currentChannelId = "general";
            refreshHub();
        } else if (res.error) {
            alert(res.error);
        }
    }
}

async function toggleChannelLock(channelId) {
    const res = await hubPost({ action: "toggle_lock", serverId: currentServerId, channelId, user: getChatUser() });
    if (res.error) alert(res.error);
    refreshHub();
}

async function promptAddChannel(type) {
    const name = prompt(`New ${type} channel name:`);
    if (!name) return;
    const res = await hubPost({ action: "create_channel", serverId: currentServerId, name, type, user: getChatUser() });
    if (res.ok && res.channel) {
        currentChannelId = res.channel.id;
        refreshHub();
    } else if (res.error) {
        alert(res.error);
    }
}

async function promptAssignRole() {
    const targetUser = prompt("Username to give a role to:");
    if (!targetUser) return;
    const roleName = prompt("Role title (e.g. Admin, Mod, VIP):", "VIP");
    if (!roleName) return;
    const roleColor = prompt("Role hex color (e.g. #ef4444, #38bdf8, #fbbf24):", "#38bdf8") || "#38bdf8";
    const res = await hubPost({ action: "set_role", serverId: currentServerId, targetUser, roleName, roleColor, user: getChatUser() });
    if (res.error) alert(res.error);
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
    if (res.ok && res.dm) {
        currentServerId = res.dm.id;
        currentChannelId = res.dm.channels[0].id;
        refreshHub();
    }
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
        for (const msg of (res.signals || [])) {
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

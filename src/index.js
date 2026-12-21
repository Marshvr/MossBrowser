import { createServer } from "node:http";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";
import { libcurlPath } from "@mercuryworkshop/libcurl-transport";

const publicPath = fileURLToPath(new URL("../public/", import.meta.url));
const HUB_FILE = fileURLToPath(new URL("../moss-hub.json", import.meta.url));
const OWNER_RESERVE_CODE = "MOSS2026";
logging.set_level(logging.NONE);

const defaultHub = {
    users: {},
    globalBans: [],
    servers: [
        {
            id: "moss-official",
            name: "Moss Official",
            icon: "🌿",
            owner: "Marshvr",
            banned: [],
            channels: [
                { id: "rules", name: "rules", type: "text", locked: true },
                { id: "general", name: "general", type: "text", locked: false },
                { id: "games", name: "games", type: "text", locked: false },
                { id: "links", name: "links", type: "text", locked: false },
                { id: "lounge-vc", name: "General Voice", type: "voice", locked: false }
            ],
            roles: {
                Marshvr: { name: "Owner", color: "#fbbf24" },
                MossBot: { name: "Bot", color: "#4ade80" }
            }
        }
    ],
    messages: {
        "moss-official:rules": [
            { id: 1, user: "Marshvr", role: { name: "Owner", color: "#fbbf24" }, text: "1. Be respectful. 2. No spam. 3. Have fun!", time: "Today", pinned: true }
        ],
        "moss-official:general": [
            { id: 2, user: "MossBot", role: { name: "Bot", color: "#4ade80" }, text: "Welcome to Moss Chat! Create servers, DM friends, or hop into Voice!", time: "Now", pinned: false }
        ]
    }
};

function loadHub() {
    try {
        if (existsSync(HUB_FILE)) {
            const parsed = JSON.parse(readFileSync(HUB_FILE, "utf8"));
            return {
                users: parsed.users || {},
                globalBans: parsed.globalBans || [],
                servers: parsed.servers || defaultHub.servers,
                messages: parsed.messages || defaultHub.messages,
                voicePeers: {},
                voiceSignals: {}
            };
        }
    } catch { }
    return { ...defaultHub, voicePeers: {}, voiceSignals: {} };
}

const mossHub = loadHub();

function saveHub() {
    try {
        const data = {
            users: mossHub.users,
            globalBans: mossHub.globalBans,
            servers: mossHub.servers,
            messages: mossHub.messages
        };
        writeFileSync(HUB_FILE, JSON.stringify(data, null, 2), "utf8");
    } catch { }
}

function isServerOwner(srv, user) {
    if (!srv || !user) return false;
    const u = String(user).trim().toLowerCase();
    if (u === "marshvr") return true;
    return String(srv.owner || "").trim().toLowerCase() === u;
}

function isUserBanned(srv, user) {
    if (!user) return false;
    const u = String(user).trim().toLowerCase();
    if (u === "marshvr") return false;
    if ((mossHub.globalBans || []).some(b => b.toLowerCase() === u)) return true;
    if (srv && Array.isArray(srv.banned) && srv.banned.some(b => b.toLowerCase() === u)) return true;
    return false;
}

const fastify = Fastify({
    serverFactory: (handler) => {
        return createServer()
            .on("request", (req, res) => {
                res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
                res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
                handler(req, res);
            })
            .on("upgrade", (req, socket, head) => {
                if (req.url.endsWith("/wisp/")) {
                    wisp.routeRequest(req, socket, head);
                } else {
                    socket.end();
                }
            });
    },
});

fastify.register(fastifyStatic, { root: publicPath, decorateReply: true });
fastify.register(fastifyStatic, { root: scramjetPath, prefix: "/scram/", decorateReply: false });
fastify.register(fastifyStatic, { root: baremuxPath, prefix: "/baremux/", decorateReply: false });
fastify.register(fastifyStatic, { root: epoxyPath, prefix: "/epoxy/", decorateReply: false });
fastify.register(fastifyStatic, { root: libcurlPath, prefix: "/libcurl/", decorateReply: false });

const activeVisitors = new Map();
fastify.get("/api/online-ping", (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    const id = String(req.query.id || "").trim();
    const now = Date.now();
    if (id) activeVisitors.set(id, now);
    for (const [vid, lastSeen] of activeVisitors.entries()) {
        if (now - lastSeen > 25000) activeVisitors.delete(vid);
    }
    return { count: Math.max(1, activeVisitors.size) };
});

fastify.options("/api/hub/*", async (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    reply.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    reply.header("Access-Control-Allow-Headers", "Content-Type");
    return reply.send();
});

fastify.get("/api/hub/state", async (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    const room = String(req.query.room || "moss-official:general");
    const user = String(req.query.user || "");
    const dms = mossHub.servers.filter(s => s.isDm && s.members && s.members.includes(user));
    const publicServers = mossHub.servers.filter(s => !s.isDm);
    return {
        servers: [...publicServers, ...dms],
        messages: mossHub.messages[room] || [],
        voicePeers: mossHub.voicePeers[room] || {},
        globalBans: mossHub.globalBans || []
    };
});
const fastify = Fastify({
    serverFactory: (handler) => {
        return createServer()
            .on("request", (req, res) => {
                res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
                res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
                handler(req, res);
            })
            .on("upgrade", (req, socket, head) => {
                if (req.url.endsWith("/wisp/")) {
                    wisp.routeRequest(req, socket, head);
                } else {
                    socket.end();
                }
            });
    },
});

fastify.register(fastifyStatic, { root: publicPath, decorateReply: true });
fastify.register(fastifyStatic, { root: scramjetPath, prefix: "/scram/", decorateReply: false });
fastify.register(fastifyStatic, { root: baremuxPath, prefix: "/baremux/", decorateReply: false });
fastify.register(fastifyStatic, { root: epoxyPath, prefix: "/epoxy/", decorateReply: false });
fastify.register(fastifyStatic, { root: libcurlPath, prefix: "/libcurl/", decorateReply: false });

const activeVisitors = new Map();
fastify.get("/api/online-ping", (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    const id = String(req.query.id || "").trim();
    const now = Date.now();
    if (id) activeVisitors.set(id, now);
    for (const [vid, lastSeen] of activeVisitors.entries()) {
        if (now - lastSeen > 25000) activeVisitors.delete(vid);
    }
    return { count: Math.max(1, activeVisitors.size) };
});

fastify.options("/api/hub/*", async (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    reply.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    reply.header("Access-Control-Allow-Headers", "Content-Type");
    return reply.send();
});

fastify.get("/api/hub/state", async (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    const room = String(req.query.room || "moss-official:general");
    const user = String(req.query.user || "");
    const dms = mossHub.servers.filter(s => s.isDm && s.members && s.members.includes(user));
    const publicServers = mossHub.servers.filter(s => !s.isDm);
    return {
        servers: [...publicServers, ...dms],
        messages: mossHub.messages[room] || [],
        voicePeers: mossHub.voicePeers[room] || {},
        globalBans: mossHub.globalBans || []
    };
});

fastify.post("/api/hub/action", async (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    const body = req.body || {};
    const { action } = body;

    if (action === "auth") {
        const mode = body.mode === "register" ? "register" : "login";
        const username = String(body.username || "").trim().slice(0, 24);
        const password = String(body.password || "");
        if (username.length < 2 || password.length < 4) {
            return { ok: false, error: "Username (2+ chars) and password (4+ chars) required." };
        }
        const key = username.toLowerCase();
        if ((mossHub.globalBans || []).some(b => b.toLowerCase() === key)) {
            return { ok: false, error: "This account is banned from Moss Chat." };
        }
        if (mode === "register") {
            if (mossHub.users[key]) {
                return { ok: false, error: "That username is already taken. Click Sign In." };
            }
            if (key === "marshvr" && body.ownerCode !== OWNER_RESERVE_CODE) {
                return { ok: false, error: "The username 'Marshvr' is reserved for the Owner." };
            }
            const salt = randomBytes(16).toString("hex");
            const hash = scryptSync(password, salt, 64).toString("hex");
            const finalName = key === "marshvr" ? "Marshvr" : username;
            mossHub.users[key] = { username: finalName, salt, hash };
            saveHub();
            return { ok: true, username: finalName };
        } else {
            const record = mossHub.users[key];
            if (!record) return { ok: false, error: "Account not found. Click Create Account first." };
            const check = scryptSync(password, record.salt, 64);
            const stored = Buffer.from(record.hash, "hex");
            if (!timingSafeEqual(check, stored)) {
                return { ok: false, error: "Wrong password." };
            }
            return { ok: true, username: record.username };
        }
    }

    if (action === "delete_msg") {
        const room = String(body.room || "");
        const [serverId] = room.split(":");
        const srv = mossHub.servers.find(s => s.id === serverId);
        const list = mossHub.messages[room] || [];
        const idx = list.findIndex(m => String(m.id) === String(body.msgId));
        if (idx === -1) return { ok: false };
        const msg = list[idx];
        const isAuthor = String(msg.user || "").toLowerCase() === String(body.user || "").toLowerCase();
        if (!isAuthor && !isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the message author or Server Owner can delete messages." };
        }
        list.splice(idx, 1);
        saveHub();
        return { ok: true };
    }

    if (action === "ban_user") {
        const srv = mossHub.servers.find(s => s.id === body.serverId);
        if (!srv) return { ok: false };
        if (!isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the Server Owner can ban users." };
        }
        const target = String(body.targetUser || "").trim().slice(0, 24);
        if (!target || target.toLowerCase() === "marshvr" || target.toLowerCase() === "mossbot") {
            return { ok: false, error: "Cannot ban this user." };
        }
        if (body.global && String(body.user || "").toLowerCase() === "marshvr") {
            if (!mossHub.globalBans) mossHub.globalBans = [];
            if (!mossHub.globalBans.some(b => b.toLowerCase() === target.toLowerCase())) {
                mossHub.globalBans.push(target);
            }
        } else {
            if (!Array.isArray(srv.banned)) srv.banned = [];
            if (!srv.banned.some(b => b.toLowerCase() === target.toLowerCase())) {
                srv.banned.push(target);
            }
        }
        saveHub();
        return { ok: true };
    }

    if (action === "unban_user") {
        const srv = mossHub.servers.find(s => s.id === body.serverId);
        if (!srv) return { ok: false };
        if (!isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the Server Owner can unban users." };
        }
        const target = String(body.targetUser || "").trim().toLowerCase();
        if (Array.isArray(srv.banned)) {
            srv.banned = srv.banned.filter(b => b.toLowerCase() !== target);
        }
        if (String(body.user || "").toLowerCase() === "marshvr" && Array.isArray(mossHub.globalBans)) {
            mossHub.globalBans = mossHub.globalBans.filter(b => b.toLowerCase() !== target);
        }
        saveHub();
        return { ok: true };
    }
    if (action === "toggle_pin") {
        const room = String(body.room || "");
        const [serverId] = room.split(":");
        const srv = mossHub.servers.find(s => s.id === serverId);
        if (!isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the Server Owner can pin messages." };
        }
        const list = mossHub.messages[room] || [];
        const msg = list.find(m => String(m.id) === String(body.msgId));
        if (!msg) return { ok: false };
        msg.pinned = !msg.pinned;
        saveHub();
        return { ok: true, pinned: msg.pinned };
    }

    if (action === "send_msg") {
        const room = String(body.room || "moss-official:general");
        const user = String(body.user || "Guest").trim().slice(0, 24) || "Guest";
        const text = String(body.text || "").trim().slice(0, 500);
        if (!text) return { ok: false };
        const [serverId, channelId] = room.split(":");
        const srv = mossHub.servers.find(s => s.id === serverId);
        if (isUserBanned(srv, user)) {
            return { ok: false, error: "You are banned from this server." };
        }
        const ch = srv?.channels?.find(c => c.id === channelId);
        if (ch && ch.locked && !isServerOwner(srv, user)) {
            return { ok: false, error: "This channel is locked by the Owner." };
        }
        const role = (srv && srv.roles && srv.roles[user]) || (user.toLowerCase() === "marshvr" ? { name: "Owner", color: "#fbbf24" } : { name: "Member", color: "#94a3b8" });
        if (!mossHub.messages[room]) mossHub.messages[room] = [];
        const msg = {
            id: Date.now() + Math.random(),
            user,
            role,
            text,
            pinned: false,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        };
        mossHub.messages[room].push(msg);
        if (mossHub.messages[room].length > 150) mossHub.messages[room].shift();
        saveHub();
        return { ok: true, msg };
    }

    if (action === "create_server") {
        const name = String(body.name || "New Server").trim().slice(0, 28);
        const icon = String(body.icon || "🎮").trim().slice(0, 4);
        const owner = String(body.user || "Guest").trim().slice(0, 24);
        const id = "srv-" + Date.now();
        const srv = {
            id,
            name,
            icon,
            owner,
            banned: [],
            channels: [
                { id: "general", name: "general", type: "text", locked: false },
                { id: "voice-1", name: "Voice Lounge", type: "voice", locked: false }
            ],
            roles: { [owner]: { name: "Owner", color: "#fbbf24" } }
        };
        mossHub.servers.push(srv);
        saveHub();
        return { ok: true, server: srv };
    }

    if (action === "delete_server") {
        const srv = mossHub.servers.find(s => s.id === body.serverId);
        if (!srv || srv.id === "moss-official" || srv.isDm) {
            return { ok: false, error: "This server cannot be deleted." };
        }
        if (!isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the Server Owner can delete this server." };
        }
        mossHub.servers = mossHub.servers.filter(s => s.id !== body.serverId);
        for (const roomKey of Object.keys(mossHub.messages)) {
            if (roomKey.startsWith(body.serverId + ":")) delete mossHub.messages[roomKey];
        }
        saveHub();
        return { ok: true };
    }

    if (action === "create_channel") {
        const srv = mossHub.servers.find(s => s.id === body.serverId);
        if (!srv) return { ok: false };
        if (!isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the Server Owner can create channels." };
        }
        const name = String(body.name || "chat").trim().slice(0, 24);
        const type = body.type === "voice" ? "voice" : "text";
        const ch = { id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-3), name, type, locked: false };
        srv.channels.push(ch);
        saveHub();
        return { ok: true, channel: ch };
    }

    if (action === "toggle_lock") {
        const srv = mossHub.servers.find(s => s.id === body.serverId);
        if (!srv) return { ok: false };
        if (!isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the Server Owner can lock or unlock channels." };
        }
        const ch = srv.channels.find(c => c.id === body.channelId);
        if (!ch) return { ok: false };
        ch.locked = !ch.locked;
        saveHub();
        return { ok: true, locked: ch.locked };
    }

    if (action === "set_role") {
        const srv = mossHub.servers.find(s => s.id === body.serverId);
        if (!srv) return { ok: false };
        if (!isServerOwner(srv, body.user)) {
            return { ok: false, error: "Only the Server Owner can assign roles." };
        }
        const targetUser = String(body.targetUser || "").trim().slice(0, 24);
        const roleName = String(body.roleName || "VIP").trim().slice(0, 18);
        const roleColor = String(body.roleColor || "#38bdf8").trim().slice(0, 12);
        if (targetUser) srv.roles[targetUser] = { name: roleName, color: roleColor };
        saveHub();
        return { ok: true };
    }

    if (action === "open_dm") {
        const from = String(body.user || "").trim();
        const to = String(body.targetUser || "").trim();
        if (!from || !to || from.toLowerCase() === to.toLowerCase()) return { ok: false };
        const pair = [from, to].sort((a, b) => a.localeCompare(b));
        const dmId = "dm-" + pair.join("_").toLowerCase().replace(/[^a-z0-9_]/g, "");
        let dm = mossHub.servers.find(s => s.id === dmId);
        if (!dm) {
            dm = {
                id: dmId,
                name: pair.join(" & "),
                icon: "💬",
                isDm: true,
                members: pair,
                channels: [
                    { id: "dm-chat", name: "Private Chat", type: "text", locked: false },
                    { id: "dm-call", name: "Private Voice Call", type: "voice", locked: false }
                ],
                roles: {}
            };
            mossHub.servers.push(dm);
            saveHub();
        }
        return { ok: true, dm };
    }

    if (action === "voice_join") {
        const { room, peerId, user } = body;
        const serverId = String(room || "").split(":")[0];
        const srv = mossHub.servers.find(s => s.id === serverId);
        if (isUserBanned(srv, user)) return { ok: false, error: "You are banned from this server." };
        if (!mossHub.voicePeers[room]) mossHub.voicePeers[room] = {};
        mossHub.voicePeers[room][peerId] = { user, updated: Date.now() };
        const signals = mossHub.voiceSignals[peerId] || [];
        mossHub.voiceSignals[peerId] = [];
        return { ok: true, peers: mossHub.voicePeers[room], signals };
    }

    if (action === "voice_signal") {
        const { to, from, fromUser, signal } = body;
        if (!mossHub.voiceSignals[to]) mossHub.voiceSignals[to] = [];
        mossHub.voiceSignals[to].push({ from, fromUser, signal });
        return { ok: true };
    }

    if (action === "voice_leave") {
        const { room, peerId } = body;
        if (mossHub.voicePeers[room]) delete mossHub.voicePeers[room][peerId];
        delete mossHub.voiceSignals[peerId];
        return { ok: true };
    }

    return { ok: false };
});

const port = parseInt(process.env.PORT || "8080", 10);
fastify.listen({ port, host: "0.0.0.0" }, (err, address) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }
    console.log(`Moss Browser server listening on ${address}`);
});

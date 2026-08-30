const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());

// USUARIOS ONLINE
const HEARTBEAT_WINDOW_MS = 30 * 1000;
const lastSeen = new Map();

app.post("/heartbeat", (req, res) => {
  const { userId } = req.body || {};
  if (!userId) return res.status(400).json({ error: "userId requerido" });
  lastSeen.set(String(userId), Date.now());
  res.json({ ok: true });
});

app.get("/count", (req, res) => {
  const now = Date.now();
  let count = 0;
  for (const [, ts] of lastSeen) {
    if (now - ts <= HEARTBEAT_WINDOW_MS) count++;
  }
  res.json({ count });
});

// PUBLICACIONES CON AUTO-BORRADO 30s
const posts = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [userId, post] of posts) {
    if (now - post.timestamp > 30000) {
      posts.delete(userId);
      console.log(`🗑️ Publicación de ${userId} eliminada (30s)`);
    }
  }
}, 1000);

app.get("/posts", (req, res) => {
  const now = Date.now();
  const type = req.query.type;
  
  for (const [userId, post] of posts) {
    if (now - post.timestamp > 30000) {
      posts.delete(userId);
    }
  }
  
  let list = Array.from(posts.values());
  if (type) list = list.filter((p) => p.type === type);
  list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  res.json({ posts: list });
});

app.post("/post", (req, res) => {
  const p = req.body || {};
  if (!p.userId || !p.name) {
    return res.status(400).json({ error: "userId y name requeridos" });
  }
  
  posts.set(String(p.userId), {
    owner: p.owner || "???",
    userId: p.userId,
    name: p.name,
    mutation: p.mutation || null,
    tier: p.tier || null,
    generation: p.generation || null,
    type: p.type === "trade" ? "trade" : "duel",
    timestamp: Date.now(),
  });
  
  console.log(`📝 ${p.owner} publicó: ${p.name} (${p.type})`);
  res.json({ ok: true });
});

app.delete("/post/:userId", (req, res) => {
  posts.delete(String(req.params.userId));
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor en puerto ${PORT}`));

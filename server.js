// server.js - contador de "usuarios online" + publicaciones compartidas (duels/trade)
// Instalar dependencias: npm install express cors
// Ejecutar: node server.js

const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());

// ---------------------------------------------------------------
// USUARIOS ONLINE (heartbeat)
// ---------------------------------------------------------------
const HEARTBEAT_WINDOW_MS = 30 * 1000; // "online" = mandó heartbeat en los últimos 30s
const lastSeen = new Map(); // userId -> timestamp del último heartbeat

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

// ---------------------------------------------------------------
// PUBLICACIONES COMPARTIDAS (duels / trade)
// Cada userId tiene UNA publicación activa; publicar de nuevo
// reemplaza la anterior automáticamente.
// ---------------------------------------------------------------
const posts = new Map(); // userId -> post

app.get("/posts", (req, res) => {
  const type = req.query.type; // opcional: "duel" | "trade"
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
  res.json({ ok: true });
});

// Quitar tu propia publicación (opcional, por si agregas un botón "Cancelar")
app.delete("/post/:userId", (req, res) => {
  posts.delete(String(req.params.userId));
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor de stats escuchando en el puerto ${PORT}`));

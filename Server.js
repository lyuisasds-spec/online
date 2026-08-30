// server.js - contador de "usuarios online" vía heartbeat
// Instalar dependencias: npm install express cors
// Ejecutar: node server.js

const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());

const HEARTBEAT_WINDOW_MS = 30 * 1000; // "online" = mandó heartbeat en los últimos 30s
const lastSeen = new Map(); // userId -> timestamp del último heartbeat

// El script de Roblox llama a esto cada 15s con su UserId
app.post("/heartbeat", (req, res) => {
  const { userId } = req.body || {};
  if (!userId) return res.status(400).json({ error: "userId requerido" });
  lastSeen.set(String(userId), Date.now());
  res.json({ ok: true });
});

// El script de Roblox pregunta esto para mostrar el número en el badge
app.get("/count", (req, res) => {
  const now = Date.now();
  let count = 0;
  for (const [, ts] of lastSeen) {
    if (now - ts <= HEARTBEAT_WINDOW_MS) count++;
  }
  res.json({ count });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor de stats escuchando en el puerto ${PORT}`));

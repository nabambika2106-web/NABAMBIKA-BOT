
import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  startBot,
  requestPairing,
  getBotStatus,
  disconnectBot,
} from "./src/bot.js";

import {
  getCommandSettings,
  setCommandEnabled,
  listCommands,
  setOwnerNumber,
} from "./src/commands.js";

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const password = process.env.ROHIT210609 || "";

if (password.length < 16) {
  throw new Error("DASHBOARD_PASSWORD must be at least 16 characters.");
}

app.use(express.json({ limit: "10kb" }));

const allowedIPs = (process.env.DASHBOARD_ALLOWLIST || "")
  .split(",")
  .map((ip) => ip.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  if (allowedIPs.length && !allowedIPs.includes(req.ip)) {
    return res.status(403).send("Access denied");
  }

  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");

  if (scheme !== "Basic" || !encoded) {
    res.set("WWW-Authenticate", 'Basic realm="NABAMBIKA"');
    return res.status(401).send("Authentication required");
  }

  let credentials;

  try {
    credentials = Buffer.from(encoded, "base64").toString();
  } catch {
    return res.status(401).send("Invalid credentials");
  }

  const separator = credentials.indexOf(":");
  const supplied = separator >= 0
    ? credentials.slice(separator + 1)
    : "";

  const a = Buffer.from(supplied);
  const b = Buffer.from(password);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).send("Invalid password");
  }

  next();
});

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
  res.json(getBotStatus());
});

app.get("/api/commands", (req, res) => {
  res.json({
    commands: listCommands(),
    settings: getCommandSettings(),
  });
});

app.post("/api/commands/:name", (req, res) => {
  const { enabled } = req.body || {};

  if (typeof enabled !== "boolean") {
    return res.status(400).json({ error: "enabled must be boolean" });
  }

  const updated = setCommandEnabled(req.params.name, enabled);

  if (!updated) {
    return res.status(404).json({ error: "Command not found" });
  }

  res.json({ success: true });
});

app.post("/api/pair", async (req, res) => {
  try {
    const { phone } = req.body || {};

    if (!phone) {
      return res.status(400).json({ error: "Phone number required" });
    }

    const code = await requestPairing(phone);
    res.json({ success: true, code });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/disconnect", async (req, res) => {
  try {
    await disconnectBot();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Disconnect failed" });
  }
});

app.listen(PORT, async () => {
  console.log(`NABAMBIKA dashboard running on port ${PORT}`);

  try {
    await startBot();
  } catch (error) {
    console.error("Bot startup failed:", error.message);
  }
});

// The server keeps your API key secret. The browser only talks to this.
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getSnapshot } from "./github.js";
import { runDebate } from "./sharks.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "../client/dist");

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_IP = 3;
const MAX_TOTAL = 50;

let totalRequests = 0;
const ipCounts = new Map();

setInterval(() => {
  totalRequests = 0;
  ipCounts.clear();
}, HOUR_MS).unref();

function roastRateLimit(req, res, next) {
  const ip = req.ip;
  const ipCount = ipCounts.get(ip) ?? 0;

  if (ipCount >= MAX_PER_IP) {
    return res.status(429).json({ error: "Rate limit exceeded: max 3 requests per IP per hour." });
  }
  if (totalRequests >= MAX_TOTAL) {
    return res.status(429).json({ error: "Global rate limit reached: max 50 requests per hour." });
  }

  ipCounts.set(ip, ipCount + 1);
  totalRequests += 1;
  next();
}

const app = express();
app.set("trust proxy", 1);
app.use(express.json());
app.use(express.static(distDir));

app.post("/api/roast", roastRateLimit, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) throw new Error("Add GEMINI_API_KEY to your .env file");
    const snapshot = await getSnapshot(req.body.url);
    const result = await runDebate(snapshot);
    res.json({ repo: snapshot.name, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));

// The server keeps your API key secret. The browser only talks to this.
import express from "express";
import { getSnapshot } from "./github.js";
import { runDebate } from "./sharks.js";

const app = express();
app.use(express.json());

app.post("/api/roast", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) throw new Error("Add GEMINI_API_KEY to your .env file");
    const snapshot = await getSnapshot(req.body.url);
    const result = await runDebate(snapshot);
    res.json({ repo: snapshot.name, ...result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(3001, "127.0.0.1", () => console.log("API on http://localhost:3001"));

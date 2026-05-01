import cors from "cors";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { analyzeTranscript } from "./ollama.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || "127.0.0.1";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendPath = path.join(__dirname, "../frontend");
const rootNodeModulesPath = path.join(__dirname, "../node_modules");

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(frontendPath));
app.use("/vendor", express.static(rootNodeModulesPath));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/analyze", async (req, res) => {
  const { transcript } = req.body ?? {};

  if (typeof transcript !== "string" || !transcript.trim()) {
    return res.status(400).json({
      error: "Transcript is required."
    });
  }

  try {
    const analysis = await analyzeTranscript(transcript);
    return res.json(analysis);
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown server error"
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Supervisor Feedback Analyzer running on http://${HOST}:${PORT}`);
});

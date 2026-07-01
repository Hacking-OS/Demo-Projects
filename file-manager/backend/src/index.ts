import express from "express";
import cors from "cors";
import multer from "multer";
import path from "node:path";
import { createReadStream } from "node:fs";
import { config } from "./config.js";
import { ensureLocalStorageDir, listLocalFiles, resolveLocalFilePath, saveLocalFile } from "./services/localStorage.js";
import { listGoogleFiles, streamGoogleFile, uploadGoogleFile } from "./services/googleDrive.js";

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/files/local", async (_req, res) => {
  try {
    const files = await listLocalFiles();
    res.json({ files });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.post("/api/files/local/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Missing file field named 'file'." });
    return;
  }

  try {
    const saved = await saveLocalFile(req.file.originalname, req.file.buffer);
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.get("/api/files/local/download/:name", async (req, res) => {
  try {
    const fullPath = await resolveLocalFilePath(req.params.name);
    const fileName = path.basename(fullPath);
    res.setHeader("Content-Disposition", `attachment; filename=\"${encodeURIComponent(fileName)}\"`);
    res.setHeader("Content-Type", "application/octet-stream");
    createReadStream(fullPath).pipe(res);
  } catch {
    res.status(404).json({ error: "File not found." });
  }
});

app.get("/api/files/google", async (_req, res) => {
  try {
    const files = await listGoogleFiles();
    res.json({ files });
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

app.post("/api/files/google/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Missing file field named 'file'." });
    return;
  }

  try {
    const uploaded = await uploadGoogleFile(
      req.file.originalname,
      req.file.buffer,
      req.file.mimetype || "application/octet-stream",
    );
    res.status(201).json(uploaded);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

app.get("/api/files/google/download/:id", async (req, res) => {
  try {
    const result = await streamGoogleFile(req.params.id);
    res.setHeader("Content-Disposition", `attachment; filename=\"${encodeURIComponent(result.name)}\"`);
    res.setHeader("Content-Type", result.mimeType);
    result.stream.pipe(res);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

const start = async () => {
  await ensureLocalStorageDir();

  app.listen(config.port, () => {
    console.log(`File Manager API running on http://localhost:${config.port}`);
  });
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { Router } from "express";
import { createReadStream } from "node:fs";
import path from "node:path";
import multer from "multer";
import { asyncHandler } from "../middleware/error.middleware.js";
import { listLocalFiles, resolveLocalFilePath, saveLocalFile } from "../../infrastructure/storage/legacy-local.js";
import { listGoogleFiles, streamGoogleFile, uploadGoogleFile } from "../../infrastructure/storage/GoogleDriveStorageProvider.js";
import { paramId } from "../../shared/params.js";

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

router.get("/local", asyncHandler(async (_req, res) => {
  const files = await listLocalFiles();
  res.json({ files });
}));

router.post("/local/upload", upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Missing file field named 'file'." });
    return;
  }
  const saved = await saveLocalFile(req.file.originalname, req.file.buffer);
  res.status(201).json(saved);
}));

router.get("/local/download/:name", asyncHandler(async (req, res) => {
  const fullPath = await resolveLocalFilePath(paramId(req.params.name));
  const fileName = path.basename(fullPath);
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(fileName)}"`);
  res.setHeader("Content-Type", "application/octet-stream");
  createReadStream(fullPath).pipe(res);
}));

router.get("/google", asyncHandler(async (_req, res) => {
  const files = await listGoogleFiles();
  res.json({ files });
}));

router.post("/google/upload", upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Missing file field named 'file'." });
    return;
  }
  const uploaded = await uploadGoogleFile(
    req.file.originalname,
    req.file.buffer,
    req.file.mimetype || "application/octet-stream",
  );
  res.status(201).json(uploaded);
}));

router.get("/google/download/:id", asyncHandler(async (req, res) => {
  const result = await streamGoogleFile(paramId(req.params.id));
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(result.name)}"`);
  res.setHeader("Content-Type", result.mimeType);
  result.stream.pipe(res);
}));

export default router;

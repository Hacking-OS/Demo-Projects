import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

const asNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const localDir = process.env.LOCAL_STORAGE_DIR?.trim() || "uploads";

export const config = {
  port: asNumber(process.env.PORT, 4000),
  frontendOrigin: process.env.FRONTEND_ORIGIN?.trim() || "http://localhost:5173",
  localStorageDir: path.resolve(process.cwd(), localDir),
  googleClientEmail: process.env.GOOGLE_CLIENT_EMAIL?.trim() || "",
  googlePrivateKey: (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  googleDriveFolderId: process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || "",
};

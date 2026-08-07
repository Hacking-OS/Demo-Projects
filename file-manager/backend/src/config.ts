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
  databaseUrl: process.env.DATABASE_URL?.trim() || "",
  jwtSecret: process.env.JWT_SECRET?.trim() || "dev-access-secret-change-in-production",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET?.trim() || "dev-refresh-secret-change-in-production",
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN?.trim() || "15m",
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN?.trim() || "7d",
  maxFailedLogins: asNumber(process.env.MAX_FAILED_LOGINS, 5),
  lockoutDurationMinutes: asNumber(process.env.LOCKOUT_DURATION_MINUTES, 15),
  localStorageDir: path.resolve(process.cwd(), localDir),
  defaultStorageProvider: (process.env.DEFAULT_STORAGE_PROVIDER?.trim() || "LOCAL") as
    | "LOCAL"
    | "GOOGLE_DRIVE",
  googleClientEmail: process.env.GOOGLE_CLIENT_EMAIL?.trim() || "",
  googlePrivateKey: (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  googleDriveFolderId: process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || "",
  chunkSizeBytes: asNumber(process.env.CHUNK_SIZE_BYTES, 5 * 1024 * 1024),
  uploadSessionTtlHours: asNumber(process.env.UPLOAD_SESSION_TTL_HOURS, 24),
};

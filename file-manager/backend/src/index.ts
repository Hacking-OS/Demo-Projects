import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import swaggerUi from "swagger-ui-express";
import { config } from "./config.js";
import { ensureAllStorageProvidersReady } from "./infrastructure/storage/storage.factory.js";
import { apiRateLimiter } from "./api/middleware/rate-limit.middleware.js";
import { globalErrorMiddleware } from "./api/middleware/error.middleware.js";
import authRoutes from "./api/routes/auth.routes.js";
import folderRoutes from "./api/routes/folders.routes.js";
import fileRoutes from "./api/routes/files.routes.js";
import recycleBinRoutes from "./api/routes/recycle-bin.routes.js";
import adminRoutes from "./api/routes/admin.routes.js";
import legacyRoutes from "./api/routes/legacy.routes.js";
import searchRoutes from "./api/routes/search.routes.js";
import filesExtRoutes from "./api/routes/files-ext.routes.js";
import sharesRoutes from "./api/routes/shares.routes.js";
import notificationsRoutes from "./api/routes/notifications.routes.js";

const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Enterprise File Manager API",
    version: "1.0.0",
    description: "REST API for enterprise document management",
  },
  servers: [{ url: `http://localhost:${config.port}`, description: "Local" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    "/api/health": {
      get: { summary: "Health check", responses: { "200": { description: "OK" } } },
    },
    "/api/auth/login": {
      post: { summary: "Login", responses: { "200": { description: "Tokens" } } },
    },
    "/api/auth/register": {
      post: { summary: "Register", responses: { "201": { description: "User created" } } },
    },
    "/api/folders/tree": {
      get: { summary: "Folder tree", security: [{ bearerAuth: [] }], responses: { "200": { description: "Tree" } } },
    },
    "/api/files/upload": {
      post: { summary: "Upload files", security: [{ bearerAuth: [] }], responses: { "201": { description: "Uploaded" } } },
    },
  },
};

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: config.frontendOrigin, credentials: true }));
app.use(compression());
app.use(express.json({ limit: "2mb" }));
app.use(apiRateLimiter);

app.get("/api/health", (_req, res) => {
  res.json({ data: { ok: true }, error: null });
});

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.use("/api/auth", authRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/files", filesExtRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/shares", sharesRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/recycle-bin", recycleBinRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/files/legacy", legacyRoutes);

app.use(globalErrorMiddleware);

const start = async () => {
  await ensureAllStorageProvidersReady();

  app.listen(config.port, () => {
    console.log(`File Manager API running on http://localhost:${config.port}`);
    console.log(`Swagger docs at http://localhost:${config.port}/api/docs`);
  });
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});

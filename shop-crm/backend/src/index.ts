import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import dashboardRoutes from "./routes/dashboard";
import customerRoutes from "./routes/customers";
import purchaseRoutes from "./routes/purchases";
import noteRoutes from "./routes/notes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3004;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/purchases", purchaseRoutes);
app.use("/api/notes", noteRoutes);

app.listen(PORT, () => {
  console.log(`Shop CRM API running on http://localhost:${PORT}`);
});

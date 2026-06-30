import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import categoryRoutes from "./routes/categories";
import authRoutes from "./routes/auth";
import productRoutes from "./routes/products";
import orderRoutes from "./routes/orders";
import reviewRoutes from "./routes/reviews";
import adminProductRoutes from "./routes/admin/products";
import adminOrderRoutes from "./routes/admin/orders";
import adminDashboardRoutes from "./routes/admin/dashboard";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin", adminDashboardRoutes);

app.listen(PORT, () => {
  console.log(`Order Management API running on http://localhost:${PORT}`);
});

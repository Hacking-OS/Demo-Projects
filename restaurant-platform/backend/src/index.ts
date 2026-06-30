import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import menuRoutes from "./routes/menu";
import discountRoutes from "./routes/discounts";
import orderRoutes from "./routes/orders";
import adminDashboardRoutes from "./routes/admin/dashboard";
import adminCategoryRoutes from "./routes/admin/categories";
import adminProductRoutes from "./routes/admin/products";
import adminOrderRoutes from "./routes/admin/orders";
import adminDiscountRoutes from "./routes/admin/discounts";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3003;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/discounts", discountRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminDashboardRoutes);
app.use("/api/admin/categories", adminCategoryRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/discounts", adminDiscountRoutes);

app.listen(PORT, () => {
  console.log(`Restaurant Platform API running on http://localhost:${PORT}`);
});

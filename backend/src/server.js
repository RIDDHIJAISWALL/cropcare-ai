const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const authRoutes = require("./routes/auth.routes");
const cropRoutes = require("./routes/crop.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const adminRoutes = require("./routes/admin.routes");
const connectDB = require("./config/db");
const User = require("./models/User");

const app = express();

// ─── Connect to Database & Seed Admin ─────────────────────────
async function initialize() {
  await connectDB();
  try {
    const adminExists = await User.findOne({ role: "Admin" });
    if (!adminExists) {
      const hashed = await bcrypt.hash("admin123", 10);
      await User.create({
        name: "CropCare Admin",
        email: "admin@cropcare.ai",
        password: hashed,
        role: "Admin",
        securityQuestion: "What is your favorite color?",
        securityAnswer: "green"
      });
      console.log("🌱 Default Admin account initialized: admin@cropcare.ai / admin123");
    }
  } catch (seedErr) {
    console.warn("Could not seed default admin:", seedErr.message);
  }
}
initialize();

// ─── Middleware ───────────────────────────────────────────────
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));

// Ensure database connection on serverless requests
app.use(async (req, res, next) => {
  try {
    await connectDB();
  } catch (_) {}
  next();
});

// ─── Routes ──────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/crop", cropRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/admin", adminRoutes);

// ─── Health Check & Root ─────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "🌱 CropCare AI Backend API is live and running!",
    endpoints: {
      health: "/api/health",
      auth: "/api/auth",
      crop: "/api/crop",
      dashboard: "/api/dashboard",
      admin: "/api/admin"
    }
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "CropCare AI Backend is running 🌱" });
});

// ─── Global Error Handler ────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

// ─── Start Server ────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== "test" && require.main === module) {
  app.listen(PORT, () => {
    console.log(`🌱 CropCare AI backend running on http://localhost:${PORT}`);
  });
}

module.exports = app;

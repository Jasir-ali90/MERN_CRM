require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");

// Connect to local MongoDB
connectDB();

const app = express();

// ---------- Global middleware ----------
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  })
);
app.use(express.json({ limit: "2mb" }));

// ---------- API routes ----------
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/contacts", require("./routes/contactRoutes"));
app.use("/api/companies", require("./routes/companyRoutes"));
app.use("/api/leads", require("./routes/leadRoutes"));
app.use("/api/deals", require("./routes/dealRoutes"));
app.use("/api/activities", require("./routes/activityRoutes"));
app.use("/api/attachments", require("./routes/attachmentRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/reports", require("./routes/reportsRoutes"));
app.use("/api/search", require("./routes/searchRoutes"));

// Health check
app.get("/api/health", (req, res) =>
  res.json({ success: true, message: "CRM API is running" })
);

// ---------- Centralized error handling ----------
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

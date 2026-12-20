const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const connectDB = require("./config/globaldatabaseconnection");
const authRoute = require("./routes/authRoute");
const visitorRoute = require("./routes/visitorRoute");
const appointmentRoute = require("./routes/appointmentRoute");
const passRoute = require("./routes/passRoute");
const checkRoute = require("./routes/checkRoute");
const dashboardRoute = require("./routes/dashboardRoute");

if (!process.env.SECRET) {
  throw new Error("SECRET must be configured before starting the API");
}

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Admin-Bootstrap-Token"],
}));

app.use(express.json({ limit: "1mb" }));

app.use("/api/auth", authRoute);
app.use("/api/visitors", visitorRoute);
app.use("/api/appointments", appointmentRoute);
app.use("/api/passes", passRoute);
app.use("/api/checklogs", checkRoute);
app.use("/api/dashboard", dashboardRoute);

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.too.large") {
    return res.status(413).json({ success: false, error: "Request body is too large" });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ success: false, error: "Malformed JSON request body" });
  }
  console.error("Unhandled API error:", error);
  return res.status(500).json({ success: false, error: "Internal server error" });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Visitor Pass API is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Unable to start Visitor Pass API:", error);
    process.exit(1);
  });

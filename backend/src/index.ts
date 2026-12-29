import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import moviesRouter, { warmCache } from "./routes/movies";
import recommendationsRouter from "./routes/recommendations";

dotenv.config();

const app = express();

app.use(express.json());
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  })
);

const PROXY_URL = process.env.PROXY_BASE_URL;

if (!PROXY_URL) {
  console.warn("⚠️ PROXY_BASE_URL is not defined in .env file!");
}

console.log("Using PROXY_URL:", PROXY_URL);

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "reviewboxd-backend" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "reviewboxd-backend" });
});

app.use("/api/recommendations", recommendationsRouter);
app.use("/", moviesRouter);

const PORT = process.env.PORT || process.env.PORT_BACKEND || 4000;
app.listen(PORT, (err?: Error) => {
  if (err) {
    console.error(`Failed to start backend server on port ${PORT}:`, err.message);
    process.exit(1);
  }
  console.log(`✅ Server running at http://localhost:${PORT}`);
  warmCache();
});
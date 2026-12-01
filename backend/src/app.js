import express from "express";
import cors from "cors";
import "dotenv/config";

import evaluationRoutes from "./modules/evaluation/evaluation.routes.js";
import liveRoutes from "./modules/live/live.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import articlesRoutes from "./modules/articles/articles.routes.js";

import errorHandler from "./middleware/errorHandler.js";

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        message: "Welcome to WikiPulse API",
        status: "running"
    });
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        service: "WikiPulse Backend",
        timestamp: new Date().toISOString()
    });
});

// Module Routes
app.use("/api/v1/hll", evaluationRoutes);
app.use("/api/live", liveRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/articles", articlesRoutes);

// Not Found Handler
app.use((req, res) => {
    res.status(404).json({
        error: "Route not found"
    });
});

// Global Error Handler
app.use(errorHandler);

export default app;

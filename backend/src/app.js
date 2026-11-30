
import express from "express";
import cors from "cors";
import "dotenv/config";
import liveRoutes from "./modules/live/live.routes.js";
import errorHandler from "./middleware/errorHandler.js";
const app = express();

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json());

// Root Route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to WikiPulse API",
        status: "running"
    });
});

// Health Check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        service: "WikiPulse Backend",
        timestamp: new Date().toISOString()
    });
});
app.use("/api/live", liveRoutes);
// Module Routes

// Not Found Handler
app.use((req, res) => {
    res.status(404).json({
        error: "Route not found"
    });
});


app.use(errorHandler);
export default app;

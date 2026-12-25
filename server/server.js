
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Main backend status endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Backend is running successfully!",
        service: "My Node.js Backend",
        status: "ONLINE",
        timestamp: new Date().toISOString()
    });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "HEALTHY",
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("Backend Server Started!");
    console.log(`Local: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/api/health`);
    console.log("--------------------------------");
});

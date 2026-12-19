
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const reviewRoutes = require("./routes/reviewRoutes");
const authRoutes = require("./routes/authRoutes");

// Create Express application
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Home route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "DevReview AI backend is running."
    });
});

// API routes
app.use("/api/reviews", reviewRoutes);
app.use("/api/auth", authRoutes);

// Start server
async function startServer() {
    try {
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(
                `DevReview AI server running on port ${PORT}`
            );
        });

        server.on("close", () => {
            console.log("[SERVER] Server closed.");
        });

        server.on("error", (error) => {
            console.error("[SERVER ERROR]", error);
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error.message
        );

        process.exit(1);
    }
}

process.on("exit", (code) => {
    console.log("[PROCESS EXIT] Code:", code);
});

startServer();

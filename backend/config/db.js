
const dns = require("dns");

// Use Google's public DNS for MongoDB SRV records
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGO_URI;

        if (!mongoURI) {
            throw new Error("MONGO_URI is missing in backend/.env");
        }

        const connection = await mongoose.connect(mongoURI);

        console.log(
            `[MongoDB] Connected: ${connection.connection.host}`
        );

    } catch (error) {
        console.error("[MongoDB ERROR]:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
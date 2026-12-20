import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";

// Create default admin account from .env if not already present!!!
async function seedAdminUser() {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
        console.warn("ADMIN_EMAIL or ADMIN_PASSWORD not set in .env - skipping admin seed.");
        return;
    }

    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
    if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await User.create({
            name: "Admin",
            email: adminEmail.toLowerCase(),
            password: hashedPassword,
            role: "admin",
        });
        console.log(`Admin account created: ${adminEmail}`);
    }
}

// Connect to MongoDB!!!
export async function connectDB() {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;

    if (!mongoUri) {
        throw new Error("MONGO_URI is missing in .env");
    }

    await mongoose.connect(mongoUri);
    console.log("MongoDB connected successfully");

    await seedAdminUser();
}

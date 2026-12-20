import mongoose from "mongoose";

// Store each user's Q&A history grouped by chat thread in MongoDB!!!
const chatHistorySchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        chatId: {
            type: String,
            default: "default",
            index: true,
        },
        title: {
            type: String,
            default: "New Chat",
        },
        question: {
            type: String,
            required: true,
        },
        answer: {
            type: String,
            required: true,
        },
        sources: [
            {
                id: String,
                source: String,
                chunkIndex: Number,
                score: Number,
            },
        ],
    },
    { timestamps: true }
);

export const ChatHistory = mongoose.model("ChatHistory", chatHistorySchema);

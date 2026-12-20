import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "crypto";
import {ChatGroq} from "@langchain/groq";
import {pdfRoutes} from "./src/routes/pdfRoutes.js";
import {authRoutes} from "./src/routes/authRoutes.js";
import {hybridRetrieval} from "./src/retrieval/10_hybrid_retrieval.js";
import {connectDB} from "./src/config/db.js";
import {verifyToken} from "./src/middleware/authMiddleware.js";
import {generalLimiter, aiLimiter} from "./src/middleware/rateLimiter.js";
import {ChatHistory} from "./src/models/ChatHistory.js";
dotenv.config();

const app=express();
const PORT=process.env.PORT || 5000;
app.set("trust proxy", 1);
app.use(cors({ origin: process.env.FRONTEND_URL || true }));
app.use(express.json());
app.use(generalLimiter);

//Register auth and pdf routes!!!
app.use("/auth",authRoutes);
app.use("/pdf",pdfRoutes);

//large language model integration with groq!!!
const llm=new ChatGroq({
    model: "openai/gpt-oss-120b",
    temperature: 0.3,
    maxTokens:2048,
    maxRetries:2
})

//input from user and reponse from user using hybrid RAG (logged-in users)!!!
app.post("/ai", verifyToken, aiLimiter, async(req,res)=>{
    try {
        const {input, chatId}=req.body ?? {};
        if (!input || !input.trim()) {
            return res.status(400).json({message: "Input is required"});
        }

        const activeChatId=chatId || crypto.randomUUID();

        // 1. Retrieve top matching chunks using hybrid search
        const results=await hybridRetrieval(input, 5);

        // 2. Build context from retrieved chunks
        const context=results
            .map((doc, i) => `[${i + 1}] (${doc.source})\n${doc.text}`)
            .join("\n\n");

        // 3. Generate answer using Groq LLM
        const response=await llm.invoke([
            {
                role:"system",
                content:"You are IP-SHAKTI, a helpful patent assistant. Answer the user's question clearly using only the provided context. If the answer is not in the context, say you do not have enough information in the documents."
            },
            {
                role:"user",
                content:`Context:\n${context}\n\nQuestion:\n${input}`
            }
        ]);

        const sources=results.map(doc => ({
            id: doc.id,
            source: doc.source,
            chunkIndex: doc.chunkIndex,
            score: doc.score
        }));

        // 4. Save Q&A to user's MongoDB chat history
        await ChatHistory.create({
            userId: req.user.id,
            chatId: activeChatId,
            title: input.trim().slice(0, 60),
            question: input.trim(),
            answer: response.content,
            sources
        });

        return res.status(200).json({
            ai: response.content,
            chatId: activeChatId,
            sources
        });
    } catch (error) {
        console.error("AI error:", error);
        return res.status(500).json({
            message: "AI request failed",
            error: error.message
        });
    }
});

// Get logged-in user's saved chat history!!!
app.get("/ai/history", verifyToken, async(req,res)=>{
    try {
        const history=await ChatHistory.find({userId: req.user.id})
            .sort({createdAt: 1});
        return res.status(200).json({history});
    } catch (error) {
        console.error("History fetch error:", error);
        return res.status(500).json({message: "Failed to load chat history"});
    }
});

// Delete one chat thread for the logged-in user!!!
app.delete("/ai/history/:chatId", verifyToken, async(req,res)=>{
    try {
        const {chatId}=req.params;
        await ChatHistory.deleteMany({userId: req.user.id, chatId});
        return res.status(200).json({message: "Chat deleted"});
    } catch (error) {
        console.error("Chat delete error:", error);
        return res.status(500).json({message: "Failed to delete chat"});
    }
});

// Clear all chat history for the logged-in user!!!
app.delete("/ai/history", verifyToken, async(req,res)=>{
    try {
        await ChatHistory.deleteMany({userId: req.user.id});
        return res.status(200).json({message: "Chat history cleared"});
    } catch (error) {
        console.error("History delete error:", error);
        return res.status(500).json({message: "Failed to clear chat history"});
    }
});

app.get("/",(req,res)=>{
    res.status(200).send("Hello from Shakti");
});
// Connect MongoDB and start server!!!
connectDB()
    .then(() => {
        const server=app.listen(PORT, ()=>{
            console.log(`Server is running on port ${PORT}`);
        });
        server.requestTimeout=0;
    })
    .catch((err) => {
        console.error("Failed to start server:", err.message);
        process.exit(1);
    });
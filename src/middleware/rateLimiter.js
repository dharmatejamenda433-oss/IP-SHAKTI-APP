import { rateLimit, ipKeyGenerator } from "express-rate-limit";

// 1. General limiter for all normal API routes (100 requests / 15 min per IP)!!!
export const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests from this IP. Please slow down and try again." },
});

// 2. Auth limiter for login and register (10 attempts / 15 min per IP)!!!
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many login or register attempts. Please try again after 15 minutes." },
});

// 3. AI chat limiter (20 questions / 1 min per logged-in user)!!!
export const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
    message: { message: "Too many questions asked. Please wait 1 minute and try again." },
});

// 4. Admin PDF upload limiter (5 uploads / 10 min per admin)!!!
export const uploadLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
    message: { message: "Too many PDF uploads. Please wait 10 minutes before uploading again." },
});

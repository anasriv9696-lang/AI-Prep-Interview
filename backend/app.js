import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRoutes from "./src/routes/auth.routes.js";
import interviewRouter from "./src/routes/interview.route.js";

const app = express();

// Trust reverse proxy (required on Render for secure cookies)
app.set("trust proxy", 1);

const allowedOrigins = [
    "http://localhost:5173",
    ...(process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",").map((url) => url.trim().replace(/\/+$/, ""))
        : []),
];

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            const normalized = origin.replace(/\/+$/, "");
            if (allowedOrigins.includes(normalized)) {
                return callback(null, true);
            }
            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
    })
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/interview", interviewRouter);

app.get("/", (req, res) => {
    res.send("Your backend is running now.");
});

// Centralized error handler (including multer upload errors)
app.use((err, req, res, next) => {
    const status = err.status || (err.name === "MulterError" ? 400 : 500);
    res.status(status).json({
        message: err.message || "Internal server error",
    });
});

export default app;

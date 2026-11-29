import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.js";
import {
    analyzeResume,
    reviewResume,
    matchJobDescription,
    generateCodingProblem,
    evaluateCodingSolution,
    generateQuestions,
    submitAnswer,
    finishInterview,
    getMyInterviews,
    getInterviewReport,
} from "../controllers/interview.controller.js";

const interviewRouter = express.Router();

interviewRouter.post("/resume", authMiddleware, upload.single("resume"), analyzeResume);
interviewRouter.post("/resume-review", authMiddleware, upload.single("resume"), reviewResume);
interviewRouter.post("/match-job", authMiddleware, upload.single("resume"), matchJobDescription);
interviewRouter.post("/coding/generate", authMiddleware, generateCodingProblem);
interviewRouter.post("/coding/evaluate", authMiddleware, evaluateCodingSolution);
interviewRouter.post("/generate-questions", authMiddleware, generateQuestions);
interviewRouter.post("/submit-answer", authMiddleware, submitAnswer);
interviewRouter.post("/finish", authMiddleware, finishInterview);
interviewRouter.get("/my-interviews", authMiddleware, getMyInterviews);
interviewRouter.get("/report/:id", authMiddleware, getInterviewReport);

export default interviewRouter;

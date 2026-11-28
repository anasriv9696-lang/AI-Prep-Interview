const express = require("express")
const authMiddleware=require("../middlewares/auth.middleware.js")
const { upload } = require("../middlewares/multer.js")
const { analyzeResume, generateQuestions, submitAnswer, finishInterview } = require("../controllers/interview.controller.js")
const interviewRouter =express.Router()

interviewRouter.post("/resume",authMiddleware,upload.single("resume"),analyzeResume)
interviewRouter.post("/generate-questions",authMiddleware,generateQuestions)
interviewRouter.post("/submit-answer",authMiddleware,submitAnswer)
interviewRouter.post("/finish",authMiddleware,finishInterview)


module.exports =interviewRouter
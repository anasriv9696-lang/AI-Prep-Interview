import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import fs from "fs";
import { askAI, extractJsonFromAI } from "../services/openRouter.services.js";
import User from "../models/model.js";
import Interview from "../models/interview.model.js";

const DIFFICULTIES = ["easy", "easy", "medium", "medium", "hard"];
const TIME_LIMITS = [60, 60, 90, 90, 120];
const ALLOWED_MODES = new Set(["HR", "Technical"]);

const clampScore = (val, max = 10) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(max, Math.round(num)));
};

const extractPdfText = async (filepath) => {
    const filebuffer = await fs.promises.readFile(filepath);
    const uint8array = new Uint8Array(filebuffer);
    const pdf = await pdfjsLib.getDocument({ data: uint8array }).promise;

    let text = "";
    for (let pagenum = 1; pagenum <= pdf.numPages; pagenum++) {
        const page = await pdf.getPage(pagenum);
        const content = await page.getTextContent();
        const pageText = content.items.map((item) => item.str).join(" ");
        text += pageText + "\n";
    }

    return text.replace(/\s+/g, " ").trim();
};

const cleanupFile = (filepath) => {
    if (filepath && fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
    }
};

const formatInterviewReport = (interview) => {
    const totalQuestions = interview.questions.length;
    let totalScore = 0;
    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
        totalScore += q.score || 0;
        totalConfidence += q.confidence || 0;
        totalCommunication += q.communication || 0;
        totalCorrectness += q.correctness || 0;
    });

    const finalScore = totalQuestions ? totalScore / totalQuestions : 0;
    const avgConfidence = totalQuestions ? totalConfidence / totalQuestions : 0;
    const avgCommunication = totalQuestions ? totalCommunication / totalQuestions : 0;
    const avgCorrectness = totalQuestions ? totalCorrectness / totalQuestions : 0;

    return {
        interviewId: interview._id,
        role: interview.role,
        experience: interview.experience,
        mode: interview.mode,
        status: interview.status,
        createdAt: interview.createdAt,
        finalScore: Number(finalScore.toFixed(1)),
        confidence: Number(avgConfidence.toFixed(1)),
        communication: Number(avgCommunication.toFixed(1)),
        correctness: Number(avgCorrectness.toFixed(1)),
        questionWiseScore: interview.questions.map((q) => ({
            question: q.question,
            difficulty: q.difficulty,
            timeLimit: q.timeLimit,
            answer: q.answer || "",
            score: q.score || 0,
            feedback: q.feedback || "",
            confidence: q.confidence || 0,
            communication: q.communication || 0,
            correctness: q.correctness || 0,
        })),
    };
};

export const analyzeResume = async (req, res) => {
    const filepath = req.file?.path;
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Resume PDF is required." });
        }

        const resumeText = await extractPdfText(filepath);
        if (!resumeText) {
            return res.status(400).json({
                message: "Could not extract text from this PDF. Please upload a text-based PDF resume.",
            });
        }

        const messages = [
            {
                role: "system",
                content: `
Extract structured data from the candidate's resume.

Return strictly valid JSON with no markdown or extra commentary:
{
  "role": "string",
  "experience": "string",
  "projects": ["project1", "project2"],
  "skills": ["skill1", "skill2"]
}
                `,
            },
            {
                role: "user",
                content: resumeText.slice(0, 8000),
            },
        ];

        const aiResponse = await askAI(messages);
        const parsed = extractJsonFromAI(aiResponse);

        return res.json({
            role: typeof parsed.role === "string" ? parsed.role : "",
            experience: typeof parsed.experience === "string" ? parsed.experience : "",
            projects: Array.isArray(parsed.projects) ? parsed.projects.map(String) : [],
            skills: Array.isArray(parsed.skills) ? parsed.skills.map(String) : [],
            resumeText,
        });
    } catch (error) {
        console.error("analyzeResume error:", error);
        return res.status(500).json({ message: error.message || "Failed to analyze resume." });
    } finally {
        cleanupFile(filepath);
    }
};

export const reviewResume = async (req, res) => {
    const filepath = req.file?.path;
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Resume PDF is required." });
        }

        const resumeText = await extractPdfText(filepath);
        if (!resumeText) {
            return res.status(400).json({
                message: "Could not extract text from this PDF. Please upload a text-based PDF resume.",
            });
        }

        const targetRole = req.body?.targetRole?.trim();

        const messages = [
            {
                role: "system",
                content: `
You are an experienced technical recruiter and ATS resume reviewer.
Analyze the candidate's resume${targetRole ? ` for the target role: ${targetRole}` : ""}.

Return strictly valid JSON with no markdown or extra commentary:
{
  "atsScore": number (0 to 100),
  "role": "detected target role",
  "experience": "detected experience level",
  "skills": ["skill1", "skill2"],
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "missingOrWeakAreas": ["gap 1", "gap 2", "gap 3"],
  "suggestions": ["actionable improvement 1", "actionable improvement 2", "actionable improvement 3"]
}
                `,
            },
            {
                role: "user",
                content: resumeText.slice(0, 8000),
            },
        ];

        const aiResponse = await askAI(messages);
        const parsed = extractJsonFromAI(aiResponse);

        return res.status(200).json({
            atsScore: clampScore(parsed.atsScore, 100),
            role: typeof parsed.role === "string" ? parsed.role : "",
            experience: typeof parsed.experience === "string" ? parsed.experience : "",
            skills: Array.isArray(parsed.skills) ? parsed.skills.map(String) : [],
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
            missingOrWeakAreas: Array.isArray(parsed.missingOrWeakAreas)
                ? parsed.missingOrWeakAreas.map(String)
                : [],
            suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.map(String) : [],
        });
    } catch (error) {
        console.error("reviewResume error:", error);
        return res.status(500).json({ message: error.message || "Failed to review resume." });
    } finally {
        cleanupFile(filepath);
    }
};

export const matchJobDescription = async (req, res) => {
    const filepath = req.file?.path;
    try {
        const jobDescription = req.body?.jobDescription?.trim() || "";
        const pastedResume = req.body?.resumeText?.trim() || "";

        if (!jobDescription || jobDescription.length < 20) {
            return res.status(400).json({
                message: "Please paste a valid job description (at least 20 characters).",
            });
        }

        let resumeText = pastedResume;
        if (filepath) {
            const pdfText = await extractPdfText(filepath);
            if (!pdfText) {
                return res.status(400).json({
                    message:
                        "Could not extract text from this PDF. Please upload a text-based PDF or paste your resume text.",
                });
            }
            resumeText = pdfText;
        }

        if (!resumeText) {
            return res.status(400).json({
                message: "Please upload your PDF resume or paste your resume text.",
            });
        }

        const messages = [
            {
                role: "system",
                content: `
You are an expert ATS system and hiring manager. Compare the candidate's resume against the target job description.
Be realistic and specific to the actual text provided.

Return strictly valid JSON with no markdown or extra commentary:
{
  "matchScore": number (0 to 100),
  "verdict": "Strong Match" | "Good Match" | "Partial Match" | "Low Match",
  "summary": "2 concise sentences explaining how well the candidate fits this job.",
  "matchingSkills": ["matched skill or qualification 1", "matched skill 2"],
  "missingSkills": ["missing required skill or experience 1", "missing skill 2"],
  "recommendations": ["specific preparation topic or resume edit 1", "recommendation 2", "recommendation 3"]
}
                `,
            },
            {
                role: "user",
                content: `JOB DESCRIPTION:\n${jobDescription.slice(0, 5000)}\n\nCANDIDATE RESUME:\n${resumeText.slice(0, 6000)}`,
            },
        ];

        const aiResponse = await askAI(messages);
        const parsed = extractJsonFromAI(aiResponse);

        const matchScore = clampScore(parsed.matchScore, 100);
        const fallbackVerdict =
            matchScore >= 80
                ? "Strong Match"
                : matchScore >= 60
                ? "Good Match"
                : matchScore >= 40
                ? "Partial Match"
                : "Low Match";

        return res.status(200).json({
            matchScore,
            verdict: typeof parsed.verdict === "string" && parsed.verdict.trim() ? parsed.verdict : fallbackVerdict,
            summary: typeof parsed.summary === "string" ? parsed.summary : "",
            matchingSkills: Array.isArray(parsed.matchingSkills)
                ? parsed.matchingSkills.map(String)
                : [],
            missingSkills: Array.isArray(parsed.missingSkills)
                ? parsed.missingSkills.map(String)
                : [],
            recommendations: Array.isArray(parsed.recommendations)
                ? parsed.recommendations.map(String)
                : [],
        });
    } catch (error) {
        console.error("matchJobDescription error:", error);
        return res.status(500).json({ message: error.message || "Failed to match job description." });
    } finally {
        cleanupFile(filepath);
    }
};

export const generateCodingProblem = async (req, res) => {
    try {
        const topic = req.body?.topic?.trim() || "Arrays & Strings";
        const difficulty = req.body?.difficulty?.trim() || "Easy";

        const messages = [
            {
                role: "system",
                content: `
Generate a practical coding interview problem for the given topic and difficulty.

Return strictly valid JSON with no markdown or extra commentary:
{
  "title": "short problem title",
  "difficulty": "${difficulty}",
  "topic": "${topic}",
  "description": "clear problem statement in 2-4 sentences",
  "examples": [
    { "input": "example input", "output": "expected output", "explanation": "brief explanation" }
  ],
  "constraints": ["constraint 1", "constraint 2"]
}
                `,
            },
            {
                role: "user",
                content: `Topic: ${topic}\nDifficulty: ${difficulty}`,
            },
        ];

        const aiResponse = await askAI(messages);
        const parsed = extractJsonFromAI(aiResponse);

        return res.status(200).json({
            title: parsed.title || "Coding Challenge",
            difficulty: parsed.difficulty || difficulty,
            topic: parsed.topic || topic,
            description: parsed.description || "",
            examples: Array.isArray(parsed.examples) ? parsed.examples : [],
            constraints: Array.isArray(parsed.constraints) ? parsed.constraints : [],
        });
    } catch (error) {
        console.error("generateCodingProblem error:", error);
        return res.status(500).json({ message: error.message || "Failed to generate coding problem." });
    }
};

export const evaluateCodingSolution = async (req, res) => {
    try {
        const { problemTitle, problemDescription, language, code } = req.body;

        if (!code || !code.trim()) {
            return res.status(400).json({ message: "Please write your solution code before submitting." });
        }

        const messages = [
            {
                role: "system",
                content: `
You are a senior software engineer reviewing a candidate's coding interview submission.
Evaluate correctness, edge cases, code quality, and time/space complexity.

Return strictly valid JSON with no markdown or extra commentary:
{
  "score": number (0 to 10),
  "status": "Accepted" | "Needs Improvement" | "Incorrect",
  "timeComplexity": "e.g., O(n)",
  "spaceComplexity": "e.g., O(1)",
  "feedback": "concise evaluation of correctness and readability",
  "improvements": ["improvement or edge case 1", "improvement 2"]
}
                `,
            },
            {
                role: "user",
                content: `Problem: ${problemTitle || "Coding Problem"}\n${problemDescription || ""}\nLanguage: ${language || "javascript"}\nSubmitted Code:\n${code.slice(0, 6000)}`,
            },
        ];

        const aiResponse = await askAI(messages);
        const parsed = extractJsonFromAI(aiResponse);

        return res.status(200).json({
            score: clampScore(parsed.score),
            status: parsed.status || "Needs Improvement",
            timeComplexity: parsed.timeComplexity || "N/A",
            spaceComplexity: parsed.spaceComplexity || "N/A",
            feedback: parsed.feedback || "",
            improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String) : [],
        });
    } catch (error) {
        console.error("evaluateCodingSolution error:", error);
        return res.status(500).json({ message: error.message || "Failed to evaluate code." });
    }
};

export const generateQuestions = async (req, res) => {
    try {
        let { role, experience, mode, resumeText, projects, skills } = req.body;

        role = role?.trim();
        experience = experience?.trim();
        mode = mode?.trim() || "Technical";

        if (!role || !experience) {
            return res.status(400).json({
                message: "Role and Experience are required.",
            });
        }

        if (!ALLOWED_MODES.has(mode)) {
            return res.status(400).json({
                message: "Mode must be either 'Technical' or 'HR'.",
            });
        }

        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({
                message: "User not found.",
            });
        }

        const cleanProjects = Array.isArray(projects) ? projects.filter(Boolean) : [];
        const cleanSkills = Array.isArray(skills) ? skills.filter(Boolean) : [];
        const projectText = cleanProjects.length ? cleanProjects.join(", ") : "None";
        const skillsText = cleanSkills.length ? cleanSkills.join(", ") : "None";
        const safeResume = resumeText?.trim() || "None";

        const userPrompt = `
Role: ${role}
Experience: ${experience}
InterviewMode: ${mode}
Projects: ${projectText}
Skills: ${skillsText}
Resume: ${safeResume.slice(0, 4000)}
        `;

        const messages = [
            {
                role: "system",
                content: `
You are a real human interviewer conducting a professional ${mode} interview.

Speak in simple, natural English as if you are directly talking to the candidate.

Generate exactly 5 interview questions.

Strict Rules:
- Each question must contain between 15 and 25 words.
- Each question must be a single complete sentence ending with a question mark.
- Do NOT number them.
- Do NOT add bullet points, explanations, or extra text before or after.
- One question per line only.
- Keep language simple and conversational.
- Questions must feel practical and realistic.

Difficulty progression:
Question 1 -> easy
Question 2 -> easy
Question 3 -> medium
Question 4 -> medium
Question 5 -> hard

Make questions based on the candidate's role, experience, interview mode, projects, skills, and resume details.
                `,
            },
            {
                role: "user",
                content: userPrompt,
            },
        ];

        const aiResponse = await askAI(messages);

        let rawLines = aiResponse
            .split("\n")
            .map((q) => q.replace(/^(\d+[\.\):\-]\s*|[-*•]\s*)/, "").replace(/^["']|["']$/g, "").trim())
            .filter((q) => q.length > 10);

        if (rawLines.length <= 1) {
            rawLines = aiResponse
                .split(/(?=\d+[\.\)]\s+)/)
                .map((q) => q.replace(/^\d+[\.\)]\s*/, "").replace(/^["']|["']$/g, "").trim())
                .filter((q) => q.length > 10);
        }

        const questionArray = rawLines.slice(0, 5);

        if (questionArray.length === 0) {
            return res.status(500).json({
                message: "AI failed to generate questions. Please try again.",
            });
        }

        const interview = await Interview.create({
            userId: user._id,
            role,
            experience,
            mode,
            resumeText: safeResume === "None" ? "" : safeResume,
            projects: cleanProjects,
            skills: cleanSkills,
            questions: questionArray.map((q, index) => ({
                question: q,
                difficulty: DIFFICULTIES[index] || "medium",
                timeLimit: TIME_LIMITS[index] || 90,
            })),
        });

        return res.status(201).json({
            interviewId: interview._id,
            userName: user.name,
            role: interview.role,
            experience: interview.experience,
            mode: interview.mode,
            questions: interview.questions,
        });
    } catch (error) {
        console.error("generateQuestions error:", error);
        return res.status(500).json({ message: error.message || "Failed to create interview." });
    }
};

export const submitAnswer = async (req, res) => {
    try {
        const { interviewId, questionIndex, answer, timeTaken } = req.body;

        if (!interviewId || questionIndex === undefined || questionIndex === null) {
            return res.status(400).json({ message: "interviewId and questionIndex are required." });
        }

        const interview = await Interview.findById(interviewId);
        if (!interview) {
            return res.status(404).json({ message: "Interview not found." });
        }

        if (interview.userId.toString() !== req.userId) {
            return res.status(403).json({ message: "Not authorized to access this interview." });
        }

        const idx = Number(questionIndex);
        if (!Number.isInteger(idx) || idx < 0 || idx >= interview.questions.length) {
            return res.status(400).json({ message: "Invalid question index." });
        }

        const question = interview.questions[idx];
        const trimmedAnswer = typeof answer === "string" ? answer.trim() : "";

        if (!trimmedAnswer) {
            question.answer = "";
            question.confidence = 0;
            question.communication = 0;
            question.correctness = 0;
            question.score = 0;
            question.feedback = "You did not submit an answer for this question.";

            await interview.save();
            return res.status(200).json({
                feedback: question.feedback,
                score: 0,
                confidence: 0,
                communication: 0,
                correctness: 0,
            });
        }

        const numericTimeTaken = Number(timeTaken);
        if (Number.isFinite(numericTimeTaken) && numericTimeTaken > question.timeLimit + 5) {
            question.answer = trimmedAnswer;
            question.confidence = 0;
            question.communication = 0;
            question.correctness = 0;
            question.score = 0;
            question.feedback = "Time limit exceeded. Answer was not evaluated.";

            await interview.save();
            return res.status(200).json({
                feedback: question.feedback,
                score: 0,
                confidence: 0,
                communication: 0,
                correctness: 0,
            });
        }

        const messages = [
            {
                role: "system",
                content: `
You are a professional human interviewer conducting a ${interview.mode} interview for a ${interview.role} (${interview.experience}) candidate.

Evaluate the candidate's answer naturally and fairly.

Score the answer from 0 to 10 in these areas:
1. Confidence - Does the answer sound clear, decisive, and well-presented?
2. Communication - Is the language simple, structured, and easy to understand?
3. Correctness - Is the answer accurate, relevant, and complete for the question?

Rules:
- Be realistic and unbiased. Do not give random high scores.
- If the answer is weak, vague, or off-topic, score low (1-4).
- If the answer is solid and detailed, score high (7-10).

Calculate:
finalScore = average of confidence, communication, and correctness (rounded to nearest whole number).

Feedback Rules:
- Write natural spoken-style human feedback (10 to 20 words).
- Sound encouraging, honest, and actionable.
- Do NOT repeat the question or explain the math.

Return ONLY valid JSON with no markdown:
{
  "confidence": number,
  "communication": number,
  "correctness": number,
  "finalScore": number,
  "feedback": "short human feedback"
}
                `,
            },
            {
                role: "user",
                content: `Question: ${question.question}\nCandidate Answer: ${trimmedAnswer}`,
            },
        ];

        const aiResponse = await askAI(messages);
        const parsed = extractJsonFromAI(aiResponse);

        const confidence = clampScore(parsed.confidence);
        const communication = clampScore(parsed.communication);
        const correctness = clampScore(parsed.correctness);
        const computedScore = Math.round((confidence + communication + correctness) / 3);
        const finalScore =
            parsed.finalScore !== undefined ? clampScore(parsed.finalScore) : computedScore;

        question.answer = trimmedAnswer;
        question.confidence = confidence;
        question.communication = communication;
        question.correctness = correctness;
        question.score = finalScore;
        question.feedback =
            typeof parsed.feedback === "string" && parsed.feedback.trim()
                ? parsed.feedback.trim()
                : "Good effort. Try providing concrete examples to strengthen your response.";

        await interview.save();

        return res.status(200).json({
            feedback: question.feedback,
            score: question.score,
            confidence: question.confidence,
            communication: question.communication,
            correctness: question.correctness,
        });
    } catch (error) {
        console.error("submitAnswer error:", error);
        return res.status(500).json({
            message: error.message || "Failed to submit answer.",
        });
    }
};

export const finishInterview = async (req, res) => {
    try {
        const { interviewId } = req.body;
        if (!interviewId) {
            return res.status(400).json({ message: "interviewId is required." });
        }

        const interview = await Interview.findById(interviewId);
        if (!interview) {
            return res.status(404).json({ message: "Interview not found." });
        }

        if (interview.userId.toString() !== req.userId) {
            return res.status(403).json({ message: "Not authorized to access this interview." });
        }

        const report = formatInterviewReport(interview);

        interview.finalScore = report.finalScore;
        interview.status = "Completed";
        await interview.save();

        return res.status(200).json({
            ...report,
            status: "Completed",
        });
    } catch (error) {
        console.error("finishInterview error:", error);
        return res.status(500).json({
            message: error.message || "Failed to finish interview.",
        });
    }
};

export const getMyInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .select("role experience mode finalScore status createdAt questions");

        const completed = interviews.filter((item) => item.status === "Completed");
        const totalQuestionsAnswered = interviews.reduce(
            (sum, item) => sum + item.questions.filter((q) => q.answer && q.answer.trim()).length,
            0
        );
        const avgScore = completed.length
            ? Number(
                  (
                      completed.reduce((sum, item) => sum + (item.finalScore || 0), 0) /
                      completed.length
                  ).toFixed(1)
              )
            : 0;

        return res.status(200).json({
            interviews: interviews.map((item) => ({
                _id: item._id,
                role: item.role,
                experience: item.experience,
                mode: item.mode,
                finalScore: Number((item.finalScore || 0).toFixed(1)),
                status: item.status,
                questionCount: item.questions.length,
                createdAt: item.createdAt,
            })),
            stats: {
                totalInterviews: interviews.length,
                completedInterviews: completed.length,
                averageScore: avgScore,
                totalQuestionsAnswered,
            },
        });
    } catch (error) {
        console.error("getMyInterviews error:", error);
        return res.status(500).json({ message: error.message || "Failed to fetch interviews." });
    }
};

export const getInterviewReport = async (req, res) => {
    try {
        const { id } = req.params;
        const interview = await Interview.findById(id);

        if (!interview) {
            return res.status(404).json({ message: "Interview report not found." });
        }

        if (interview.userId.toString() !== req.userId) {
            return res.status(403).json({ message: "Not authorized to view this report." });
        }

        return res.status(200).json(formatInterviewReport(interview));
    } catch (error) {
        console.error("getInterviewReport error:", error);
        return res.status(500).json({ message: error.message || "Failed to fetch report." });
    }
};

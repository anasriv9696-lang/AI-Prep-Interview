import { useState } from "react";
import axios from "axios";
import API_URL from "../config/api";

const DEFAULT_PROBLEM = {
    title: "Largest Element in an Array",
    difficulty: "Easy",
    topic: "Arrays & Strings",
    description:
        "Given an integer array nums, write a function to find and return the largest element in the array without sorting it.",
    examples: [
        {
            input: "nums = [3, 10, 4, 21, 7]",
            output: "21",
            explanation: "21 is the maximum value in the array.",
        },
    ],
    constraints: ["1 <= nums.length <= 10^5", "-10^9 <= nums[i] <= 10^9"],
};

function CodingInterview() {
    const [topic, setTopic] = useState("Arrays & Strings");
    const [difficulty, setDifficulty] = useState("Easy");
    const [problem, setProblem] = useState(DEFAULT_PROBLEM);
    const [language, setLanguage] = useState("javascript");
    const [code, setCode] = useState("// Write your solution here\n");
    const [generating, setGenerating] = useState(false);
    const [evaluating, setEvaluating] = useState(false);
    const [evaluation, setEvaluation] = useState(null);
    const [error, setError] = useState("");

    async function handleGenerateProblem() {
        setGenerating(true);
        setError("");
        setEvaluation(null);

        try {
            const res = await axios.post(
                `${API_URL}/interview/coding/generate`,
                { topic, difficulty },
                { withCredentials: true }
            );
            setProblem(res.data);
            setCode("// Write your solution here\n");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to generate coding problem.");
        } finally {
            setGenerating(false);
        }
    }

    async function handleSubmitCode() {
        if (!code.trim()) {
            setError("Please write your solution code first.");
            return;
        }

        setEvaluating(true);
        setError("");
        setEvaluation(null);

        try {
            const res = await axios.post(
                `${API_URL}/interview/coding/evaluate`,
                {
                    problemTitle: problem.title,
                    problemDescription: problem.description,
                    language,
                    code,
                },
                { withCredentials: true }
            );
            setEvaluation(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to evaluate your solution.");
        } finally {
            setEvaluating(false);
        }
    }

    return (
        <div className="interview-page">
            <h1>Coding Interview</h1>
            <p>Generate coding challenges and get instant AI code review & complexity analysis.</p>

            {error && <div className="error-banner">{error}</div>}

            <div className="dashboard-section">
                <div className="setup-grid">
                    <div className="input-group">
                        <label>Topic</label>
                        <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                            <option value="Arrays & Strings">Arrays & Strings</option>
                            <option value="Hashing & Two Pointers">Hashing & Two Pointers</option>
                            <option value="Linked Lists & Stacks">Linked Lists & Stacks</option>
                            <option value="Trees & Graphs">Trees & Graphs</option>
                            <option value="Dynamic Programming">Dynamic Programming</option>
                        </select>
                    </div>

                    <div className="input-group">
                        <label>Difficulty</label>
                        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                        </select>
                    </div>
                </div>

                <button type="button" onClick={handleGenerateProblem} disabled={generating}>
                    {generating ? "Generating Challenge..." : "Generate New Problem"}
                </button>
            </div>

            <div className="dashboard-section">
                <div className="rq-header" style={{ marginBottom: "10px" }}>
                    <h3>{problem.title}</h3>
                    <span className={`difficulty-pill diff-${(problem.difficulty || "easy").toLowerCase()}`}>
                        {problem.difficulty}
                    </span>
                </div>
                <p style={{ lineHeight: "1.6", marginBottom: "12px" }}>{problem.description}</p>

                {problem.examples?.length > 0 && (
                    <div className="rq-answer-box" style={{ marginBottom: "10px" }}>
                        {problem.examples.map((ex, idx) => (
                            <div key={idx} style={{ marginBottom: "6px" }}>
                                <strong>Example {idx + 1}:</strong> Input: <code>{ex.input}</code> → Output:{" "}
                                <code>{ex.output}</code>
                                {ex.explanation ? ` (${ex.explanation})` : ""}
                            </div>
                        ))}
                    </div>
                )}

                {problem.constraints?.length > 0 && (
                    <p className="report-meta">
                        <strong>Constraints:</strong> {problem.constraints.join(" • ")}
                    </p>
                )}
            </div>

            <div className="dashboard-section">
                <label style={{ fontWeight: 600 }}>Language</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                    <option value="javascript">JavaScript</option>
                    <option value="java">Java</option>
                    <option value="python">Python</option>
                    <option value="cpp">C++</option>
                </select>

                <textarea
                    className="code-editor"
                    rows="14"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                />

                <button type="button" onClick={handleSubmitCode} disabled={evaluating}>
                    {evaluating ? "Reviewing Code..." : "Submit Code for AI Review"}
                </button>
            </div>

            {evaluation && (
                <div className="feedback-result-card">
                    <div className="feedback-card-header">
                        <h4>Status: {evaluation.status}</h4>
                        <span className="feedback-score-badge">Score: {evaluation.score} / 10</span>
                    </div>

                    <div className="feedback-mini-metrics">
                        <span>Time Complexity: {evaluation.timeComplexity}</span>
                        <span>Space Complexity: {evaluation.spaceComplexity}</span>
                    </div>

                    <p className="feedback-text">{evaluation.feedback}</p>

                    {evaluation.improvements?.length > 0 && (
                        <div>
                            <strong>Suggestions & Edge Cases:</strong>
                            <ul style={{ paddingLeft: "20px", marginTop: "6px", lineHeight: "1.7" }}>
                                {evaluation.improvements.map((imp, idx) => (
                                    <li key={idx}>{imp}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default CodingInterview;

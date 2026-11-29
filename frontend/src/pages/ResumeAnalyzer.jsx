import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import API_URL from "../config/api";

function ResumeAnalyzer() {
    const [file, setFile] = useState(null);
    const [targetRole, setTargetRole] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [analysis, setAnalysis] = useState(null);

    function handleFileChange(event) {
        setError("");
        setFile(event.target.files?.[0] || null);
    }

    async function handleUpload() {
        if (!file) {
            setError("Please select a PDF resume first.");
            return;
        }

        setLoading(true);
        setError("");
        setAnalysis(null);

        const formData = new FormData();
        formData.append("resume", file);
        if (targetRole.trim()) {
            formData.append("targetRole", targetRole.trim());
        }

        try {
            const res = await axios.post(`${API_URL}/interview/resume-review`, formData, {
                withCredentials: true,
            });
            setAnalysis(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to analyze resume.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="interview-page">
            <h1>Resume Analyzer</h1>
            <p>Upload your PDF resume for an ATS score, detected skills, and actionable improvements.</p>

            {error && <div className="error-banner">{error}</div>}

            <div className="upload-box">
                <h3>Upload Your Resume (PDF)</h3>

                <input
                    type="text"
                    placeholder="Optional: Target Role (e.g., Frontend Developer)"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    style={{ maxWidth: "420px", margin: "12px auto", display: "block" }}
                />

                <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileChange}
                    style={{ maxWidth: "420px", margin: "10px auto", display: "block" }}
                />

                <button type="button" onClick={handleUpload} disabled={loading}>
                    {loading ? "Analyzing Resume..." : "Analyze Resume"}
                </button>
            </div>

            {analysis ? (
                <div className="report-container">
                    <div className="report-header-card">
                        <div className="report-header-info">
                            <h2>{analysis.role || "Resume Evaluation"}</h2>
                            <p className="report-meta">
                                Experience detected: {analysis.experience || "Not specified"}
                            </p>
                            {analysis.skills?.length > 0 && (
                                <div className="skills-after-analyzing" style={{ marginTop: "12px" }}>
                                    {analysis.skills.map((skill, idx) => (
                                        <span className="skillset" key={idx}>
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="report-score-gauge">
                            <CircularProgressbar
                                value={analysis.atsScore}
                                text={`${analysis.atsScore}/100`}
                                styles={buildStyles({
                                    textSize: "19px",
                                    pathColor: "#6848df",
                                    textColor: "#202039",
                                    trailColor: "#ece8ff",
                                })}
                            />
                            <span>ATS Score</span>
                        </div>
                    </div>

                    <div className="setup-grid">
                        <div className="dashboard-section">
                            <h3>Strengths</h3>
                            <ul style={{ paddingLeft: "20px", lineHeight: "1.8" }}>
                                {(analysis.strengths || []).map((s, idx) => (
                                    <li key={idx}>{s}</li>
                                ))}
                            </ul>
                        </div>

                        <div className="dashboard-section">
                            <h3>Missing / Weak Areas</h3>
                            <ul style={{ paddingLeft: "20px", lineHeight: "1.8" }}>
                                {(analysis.missingOrWeakAreas || []).map((gap, idx) => (
                                    <li key={idx}>{gap}</li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <div className="dashboard-section">
                        <h3>Actionable Suggestions</h3>
                        <ul style={{ paddingLeft: "20px", lineHeight: "1.8" }}>
                            {(analysis.suggestions || []).map((tip, idx) => (
                                <li key={idx}>{tip}</li>
                            ))}
                        </ul>

                        <div style={{ marginTop: "16px" }}>
                            <Link to="/interview" className="btn-primary-link">
                                Start Mock Interview
                            </Link>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="dashboard-section">
                    <h2>Analysis includes</h2>
                    <ul style={{ paddingLeft: "20px", lineHeight: "1.8" }}>
                        <li>ATS compatibility score (0–100)</li>
                        <li>Detected role, experience level, and skills</li>
                        <li>Resume strengths and weak or missing areas</li>
                        <li>Actionable improvement recommendations</li>
                    </ul>
                </div>
            )}
        </div>
    );
}

export default ResumeAnalyzer;

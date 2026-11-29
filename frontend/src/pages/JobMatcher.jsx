import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { FaFileUpload, FaCheckCircle, FaTimesCircle } from "react-icons/fa";
import API_URL from "../config/api";

function JobMatcher() {
    const [resumeFile, setResumeFile] = useState(null);
    const [resumeText, setResumeText] = useState("");
    const [jobDescription, setJobDescription] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);

    async function handleMatch() {
        if (!resumeFile && !resumeText.trim()) {
            setError("Please upload your PDF resume or paste your resume text.");
            return;
        }
        if (jobDescription.trim().length < 20) {
            setError("Please paste the job description (at least 20 characters).");
            return;
        }

        setLoading(true);
        setError("");
        setResult(null);

        try {
            const formData = new FormData();
            if (resumeFile) {
                formData.append("resume", resumeFile);
            }
            if (resumeText.trim()) {
                formData.append("resumeText", resumeText.trim());
            }
            formData.append("jobDescription", jobDescription.trim());

            const res = await axios.post(`${API_URL}/interview/match-job`, formData, {
                withCredentials: true,
            });
            setResult(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to analyze job match.");
        } finally {
            setLoading(false);
        }
    }

    const scoreColor =
        (result?.matchScore || 0) >= 75
            ? "#10b981"
            : (result?.matchScore || 0) >= 50
            ? "#f59e0b"
            : "#ef4444";

    return (
        <div className="interview-page">
            <h1>Job Description Matcher</h1>
            <p>Upload your resume and paste a job description to check your ATS fit and skill gaps.</p>

            {error && <div className="error-banner">{error}</div>}

            <div className="setup-card">
                <div className="setup-grid">
                    <div>
                        <h3>1. Your Resume</h3>
                        <div
                            className="resume-dropzone"
                            style={{ marginTop: "10px", marginBottom: "12px" }}
                            onClick={() => document.getElementById("jobMatcherResume")?.click()}
                        >
                            <FaFileUpload size={24} />
                            <input
                                id="jobMatcherResume"
                                type="file"
                                accept="application/pdf,.pdf"
                                hidden
                                onChange={(e) => {
                                    setError("");
                                    setResumeFile(e.target.files?.[0] || null);
                                }}
                            />
                            <p className="dropzone-title">
                                {resumeFile ? resumeFile.name : "Click to upload Resume PDF"}
                            </p>
                            <span className="dropzone-hint">Max 5MB PDF</span>
                        </div>

                        <label style={{ fontSize: "13px", fontWeight: 600, color: "#4b4668" }}>
                            Or paste resume text directly:
                        </label>
                        <textarea
                            rows={5}
                            value={resumeText}
                            onChange={(e) => setResumeText(e.target.value)}
                            placeholder="Paste your resume summary, skills, and experience if not uploading a PDF..."
                        />
                    </div>

                    <div>
                        <h3>2. Target Job Description</h3>
                        <textarea
                            rows={11}
                            value={jobDescription}
                            onChange={(e) => setJobDescription(e.target.value)}
                            placeholder="Paste the complete job description, required skills, and responsibilities here..."
                            style={{ marginTop: "10px" }}
                        />
                    </div>
                </div>

                <button
                    type="button"
                    className="start-interview-btn"
                    onClick={handleMatch}
                    disabled={loading}
                >
                    {loading ? "Analyzing Resume vs Job Description..." : "Analyze Job Match"}
                </button>
            </div>

            {result && (
                <div className="report-container" style={{ marginTop: "24px" }}>
                    <div className="report-header-card">
                        <div className="report-header-info">
                            <div className="report-badges">
                                <span className="badge badge-primary">{result.verdict}</span>
                            </div>
                            <h2>Job Compatibility Result</h2>
                            <p className="report-date" style={{ fontSize: "15px", color: "#32314d" }}>
                                {result.summary}
                            </p>
                        </div>

                        <div className="report-score-gauge">
                            <CircularProgressbar
                                value={result.matchScore}
                                text={`${result.matchScore}%`}
                                styles={buildStyles({
                                    textSize: "22px",
                                    pathColor: scoreColor,
                                    textColor: "#202039",
                                    trailColor: "#ece8ff",
                                })}
                            />
                            <span>Match Score</span>
                        </div>
                    </div>

                    <div className="setup-grid">
                        <div className="dashboard-section">
                            <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#166534" }}>
                                <FaCheckCircle /> Matching Skills
                            </h3>
                            {result.matchingSkills?.length ? (
                                <div className="skills-after-analyzing" style={{ marginTop: "12px" }}>
                                    {result.matchingSkills.map((skill, idx) => (
                                        <span className="badge badge-excellent" key={idx}>
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p>No strong skill matches detected.</p>
                            )}
                        </div>

                        <div className="dashboard-section">
                            <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#991b1b" }}>
                                <FaTimesCircle /> Missing Skills / Gaps
                            </h3>
                            {result.missingSkills?.length ? (
                                <div className="skills-after-analyzing" style={{ marginTop: "12px" }}>
                                    {result.missingSkills.map((skill, idx) => (
                                        <span className="badge badge-low" key={idx}>
                                            {skill}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p>No major missing skills found!</p>
                            )}
                        </div>
                    </div>

                    {result.recommendations?.length > 0 && (
                        <div className="dashboard-section">
                            <h3>Recommended Preparation & Resume Improvements</h3>
                            <ul style={{ paddingLeft: "20px", lineHeight: "1.8", marginTop: "10px" }}>
                                {result.recommendations.map((rec, idx) => (
                                    <li key={idx}>{rec}</li>
                                ))}
                            </ul>
                            <div style={{ marginTop: "16px" }}>
                                <Link to="/interview" className="btn-primary-link">
                                    Practice Interview for This Role
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default JobMatcher;

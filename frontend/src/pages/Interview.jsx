import { useState } from "react";
import { FaBriefcase, FaFileUpload, FaUserTie, FaCheckCircle, FaTrashAlt } from "react-icons/fa";
import axios from "axios";
import API_URL from "../config/api";
import Startinterview from "./Startinterview.jsx";
import InterviewReport from "../components/InterviewReport.jsx";

const cleanDetected = (val) => {
    if (!val || typeof val !== "string") return "";
    const trimmed = val.trim();
    if (/^(n\/a|none|not specified|unknown|null)$/i.test(trimmed)) return "";
    return trimmed;
};

function Interview() {
    const [role, setRole] = useState("");
    const [experience, setExperience] = useState("");
    const [mode, setMode] = useState("Technical");
    const [resumefile, setResumefile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [projects, setProjects] = useState([]);
    const [skills, setSkills] = useState([]);
    const [resumeText, setResumeText] = useState("");
    const [detectedRole, setDetectedRole] = useState("");
    const [detectedExperience, setDetectedExperience] = useState("");
    const [analysisdone, setAnalysisdone] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [error, setError] = useState("");
    const [step, setStep] = useState(1);
    const [interviewData, setInterviewData] = useState(null);
    const [reportData, setReportData] = useState(null);

    const runResumeAnalysis = async (file) => {
        const formdata = new FormData();
        formdata.append("resume", file);

        const result = await axios.post(`${API_URL}/interview/resume`, formdata, {
            withCredentials: true,
        });

        const parsedRole = cleanDetected(result.data.role);
        const parsedExp = cleanDetected(result.data.experience);
        const parsedProjects = result.data.projects || [];
        const parsedSkills = result.data.skills || [];
        const parsedText = result.data.resumeText || "";

        setDetectedRole(parsedRole);
        setDetectedExperience(parsedExp);
        // Only pre-fill role/experience if the user left them blank
        setRole((prev) => (prev.trim() ? prev : parsedRole));
        setExperience((prev) => (prev.trim() ? prev : parsedExp));
        setProjects(parsedProjects);
        setSkills(parsedSkills);
        setResumeText(parsedText);
        setAnalysisdone(true);

        return {
            parsedRole,
            parsedExp,
            parsedProjects,
            parsedSkills,
            parsedText,
        };
    };

    const handleUploadResume = async () => {
        if (!resumefile || analyzing) return;
        setAnalyzing(true);
        setError("");

        try {
            await runResumeAnalysis(resumefile);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to analyze resume. Please try again.");
        } finally {
            setAnalyzing(false);
        }
    };

    const handleClearResume = () => {
        setResumefile(null);
        setProjects([]);
        setSkills([]);
        setResumeText("");
        setDetectedRole("");
        setDetectedExperience("");
        setAnalysisdone(false);
        setError("");
    };

    const handleStart = async () => {
        if (loading || analyzing) return;
        if (!resumefile && (!role.trim() || !experience.trim())) {
            setError("Please enter both your target role and experience level.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            let finalRole = role.trim();
            let finalExp = experience.trim();
            let finalResumeText = resumeText;
            let finalProjects = projects;
            let finalSkills = skills;

            // If user selected a PDF but didn't click "Analyze Resume" first, analyze it automatically
            if (resumefile && !analysisdone) {
                const extracted = await runResumeAnalysis(resumefile);
                finalRole = finalRole || extracted.parsedRole;
                finalExp = finalExp || extracted.parsedExp;
                finalResumeText = extracted.parsedText;
                finalProjects = extracted.parsedProjects;
                finalSkills = extracted.parsedSkills;
            }

            if (!finalRole || !finalExp) {
                setError("Please enter both your target role and experience level.");
                return;
            }

            const result = await axios.post(
                `${API_URL}/interview/generate-questions`,
                {
                    role: finalRole,
                    experience: finalExp,
                    mode,
                    resumeText: finalResumeText,
                    projects: finalProjects,
                    skills: finalSkills,
                },
                { withCredentials: true }
            );

            setInterviewData(result.data);
            setReportData(null);
            setStep(2);
        } catch (err) {
            setError(
                err.response?.data?.message || "Failed to start interview. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleInterviewFinish = (report) => {
        setReportData(report);
        setStep(3);
    };

    const handleRestart = () => {
        setInterviewData(null);
        setReportData(null);
        setError("");
        setStep(1);
    };

    const showRoleSuggestion =
        analysisdone && detectedRole && role.trim().toLowerCase() !== detectedRole.toLowerCase();
    const showExpSuggestion =
        analysisdone &&
        detectedExperience &&
        experience.trim().toLowerCase() !== detectedExperience.toLowerCase();

    return (
        <div className="interview-page">
            <div className="interview-page-header">
                <div>
                    <h1>AI Mock Interview</h1>
                    <p>Practice realistic Technical & HR interviews with voice and instant AI evaluation.</p>
                </div>

                <div className="stepper">
                    <div className={`step-item ${step >= 1 ? "active" : ""}`}>
                        <span>1</span> Setup
                    </div>
                    <div className="step-line" />
                    <div className={`step-item ${step >= 2 ? "active" : ""}`}>
                        <span>2</span> Interview
                    </div>
                    <div className="step-line" />
                    <div className={`step-item ${step >= 3 ? "active" : ""}`}>
                        <span>3</span> Report
                    </div>
                </div>
            </div>

            {step === 1 && (
                <div className="setup-card">
                    <h2>Interview Setup</h2>
                    <p className="setup-subtitle">
                        Enter your target role and experience, and optionally upload your PDF resume so PrepAI can tailor questions to your background.
                    </p>

                    {error && <div className="error-banner">{error}</div>}

                    <div className="setup-grid">
                        <div className="input-group">
                            <label>Target Role</label>
                            <div className="input-with-icon">
                                <FaUserTie />
                                <input
                                    type="text"
                                    placeholder="e.g., Full Stack Developer, Java Backend Engineer"
                                    onChange={(e) => setRole(e.target.value)}
                                    value={role}
                                />
                            </div>
                            {showRoleSuggestion && (
                                <button
                                    type="button"
                                    className="suggestion-chip"
                                    onClick={() => setRole(detectedRole)}
                                >
                                    Resume detected "{detectedRole}" — Use this
                                </button>
                            )}
                        </div>

                        <div className="input-group">
                            <label>Experience Level</label>
                            <div className="input-with-icon">
                                <FaBriefcase />
                                <input
                                    type="text"
                                    placeholder="e.g., Fresher, 2 years, Senior"
                                    onChange={(e) => setExperience(e.target.value)}
                                    value={experience}
                                />
                            </div>
                            {showExpSuggestion && (
                                <button
                                    type="button"
                                    className="suggestion-chip"
                                    onClick={() => setExperience(detectedExperience)}
                                >
                                    Resume detected "{detectedExperience}" — Use this
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="input-group">
                        <label>Interview Mode</label>
                        <div className="mode-selector">
                            <button
                                type="button"
                                className={`mode-btn ${mode === "Technical" ? "selected" : ""}`}
                                onClick={() => setMode("Technical")}
                            >
                                Technical Interview
                            </button>
                            <button
                                type="button"
                                className={`mode-btn ${mode === "HR" ? "selected" : ""}`}
                                onClick={() => setMode("HR")}
                            >
                                HR / Behavioral Interview
                            </button>
                        </div>
                    </div>

                    {!analysisdone ? (
                        <div
                            className="resume-dropzone"
                            onClick={() => document.getElementById("resumeUpload")?.click()}
                        >
                            <FaFileUpload size={28} />
                            <input
                                type="file"
                                accept="application/pdf,.pdf"
                                id="resumeUpload"
                                hidden
                                onClick={(e) => {
                                    e.target.value = null;
                                }}
                                onChange={(e) => {
                                    setError("");
                                    setResumefile(e.target.files?.[0] || null);
                                }}
                            />
                            <p className="dropzone-title">
                                {resumefile ? resumefile.name : "Upload Resume PDF (Optional)"}
                            </p>
                            <span className="dropzone-hint">
                                Max 5MB • Extracts skills & projects without overwriting your inputs
                            </span>

                            {resumefile && (
                                <button
                                    type="button"
                                    className="analyze-btn"
                                    disabled={analyzing}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleUploadResume();
                                    }}
                                >
                                    {analyzing ? "Analyzing Resume..." : "Analyze Resume"}
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="resume-analysis-card">
                            <div className="analysis-header">
                                <h3>
                                    <FaCheckCircle /> Resume Analyzed Successfully
                                </h3>
                                <button
                                    type="button"
                                    className="clear-resume-btn"
                                    onClick={handleClearResume}
                                >
                                    <FaTrashAlt /> Change Resume
                                </button>
                            </div>

                            {projects.length > 0 && (
                                <div className="analysis-block">
                                    <p>Detected Projects:</p>
                                    <ul>
                                        {projects.map((p, i) => (
                                            <li key={i}>{p}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {skills.length > 0 && (
                                <div className="analysis-block">
                                    <p>Detected Skills:</p>
                                    <div className="skills-after-analyzing">
                                        {skills.map((s, i) => (
                                            <span className="skillset" key={i}>
                                                {s}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        type="button"
                        className="start-interview-btn"
                        disabled={(!resumefile && (!role.trim() || !experience.trim())) || loading || analyzing}
                        onClick={handleStart}
                    >
                        {loading ? "Generating Personalized Questions..." : "Start AI Interview"}
                    </button>
                </div>
            )}

            {step === 2 && interviewData && (
                <Startinterview
                    interviewData={interviewData}
                    onFinish={handleInterviewFinish}
                    onExit={handleRestart}
                />
            )}

            {step === 3 && reportData && (
                <InterviewReport report={reportData} onRestart={handleRestart} />
            )}
        </div>
    );
}

export default Interview;

import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { Award, CheckCircle2, Printer, RotateCcw, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

function getPerformanceLabel(score) {
    if (score >= 8) return { label: "Excellent Performance", tone: "excellent" };
    if (score >= 6) return { label: "Good Performance", tone: "good" };
    if (score >= 4) return { label: "Fair — Keep Practicing", tone: "fair" };
    return { label: "Needs Improvement", tone: "low" };
}

function InterviewReport({ report, onRestart, onBack }) {
    if (!report) return null;

    const {
        role,
        experience,
        mode,
        createdAt,
        finalScore = 0,
        confidence = 0,
        communication = 0,
        correctness = 0,
        questionWiseScore = [],
    } = report;

    const perf = getPerformanceLabel(finalScore);
    const scorePercent = Math.max(0, Math.min(100, (finalScore / 10) * 100));

    const metrics = [
        { label: "Confidence", value: confidence, color: "#6848df" },
        { label: "Communication", value: communication, color: "#0ea5e9" },
        { label: "Correctness", value: correctness, color: "#10b981" },
    ];

    return (
        <div className="report-container">
            <div className="report-header-card">
                <div className="report-header-info">
                    <div className="report-badges">
                        <span className="badge badge-primary">{mode || "Technical"} Interview</span>
                        {experience && <span className="badge badge-neutral">{experience}</span>}
                        <span className={`badge badge-${perf.tone}`}>{perf.label}</span>
                    </div>
                    <h2>{role || "Mock Interview"} — Performance Report</h2>
                    {createdAt && (
                        <p className="report-date">
                            Completed on {new Date(createdAt).toLocaleString()}
                        </p>
                    )}
                </div>

                <div className="report-score-gauge">
                    <CircularProgressbar
                        value={scorePercent}
                        text={`${finalScore}/10`}
                        styles={buildStyles({
                            textSize: "20px",
                            pathColor: "#6848df",
                            textColor: "#202039",
                            trailColor: "#ece8ff",
                        })}
                    />
                    <span>Overall Score</span>
                </div>
            </div>

            <div className="report-metrics-grid">
                {metrics.map((metric) => (
                    <div className="report-metric-card" key={metric.label}>
                        <div className="metric-top">
                            <span>{metric.label}</span>
                            <strong>{metric.value} / 10</strong>
                        </div>
                        <div className="metric-bar-bg">
                            <div
                                className="metric-bar-fill"
                                style={{
                                    width: `${Math.min(100, (metric.value / 10) * 100)}%`,
                                    backgroundColor: metric.color,
                                }}
                            />
                        </div>
                    </div>
                ))}
            </div>

            <div className="report-questions-section">
                <h3>
                    <Award size={20} /> Question-by-Question Evaluation
                </h3>

                <div className="report-questions-list">
                    {questionWiseScore.map((item, idx) => (
                        <div className="report-question-card" key={idx}>
                            <div className="rq-header">
                                <span className="rq-number">Question {idx + 1}</span>
                                <div className="rq-tags">
                                    {item.difficulty && (
                                        <span className={`difficulty-pill diff-${item.difficulty}`}>
                                            {item.difficulty}
                                        </span>
                                    )}
                                    <span className="rq-score-pill">Score: {item.score}/10</span>
                                </div>
                            </div>

                            <p className="rq-question">{item.question}</p>

                            <div className="rq-answer-box">
                                <strong>Your Answer:</strong>
                                <p>{item.answer ? item.answer : <em>No answer submitted.</em>}</p>
                            </div>

                            <div className="rq-feedback-box">
                                <strong>
                                    <CheckCircle2 size={15} /> AI Feedback:
                                </strong>
                                <p>{item.feedback || "No feedback recorded."}</p>
                            </div>

                            <div className="rq-subscores">
                                <span>Confidence: {item.confidence}/10</span>
                                <span>Communication: {item.communication}/10</span>
                                <span>Correctness: {item.correctness}/10</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="report-actions no-print">
                {onBack && (
                    <button type="button" className="btn-secondary" onClick={onBack}>
                        <ArrowLeft size={16} /> Back to Reports
                    </button>
                )}

                <button type="button" className="btn-secondary" onClick={() => window.print()}>
                    <Printer size={16} /> Print / Save PDF
                </button>

                {onRestart ? (
                    <button type="button" className="btn-primary" onClick={onRestart}>
                        <RotateCcw size={16} /> Practice New Interview
                    </button>
                ) : (
                    <Link to="/interview" className="btn-primary-link">
                        <RotateCcw size={16} /> Start New Interview
                    </Link>
                )}
            </div>
        </div>
    );
}

export default InterviewReport;

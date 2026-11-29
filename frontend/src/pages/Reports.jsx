import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import API_URL from "../config/api";
import InterviewReport from "../components/InterviewReport";

function Reports() {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedReport, setSelectedReport] = useState(null);
    const [loadingReport, setLoadingReport] = useState(false);

    useEffect(() => {
        const fetchInterviews = async () => {
            try {
                const res = await axios.get(`${API_URL}/interview/my-interviews`, {
                    withCredentials: true,
                });
                setInterviews(res.data.interviews || []);
            } catch (err) {
                setError(err.response?.data?.message || "Failed to load interview reports.");
            } finally {
                setLoading(false);
            }
        };

        fetchInterviews();
    }, []);

    const handleViewReport = async (id) => {
        setLoadingReport(true);
        setError("");
        try {
            const res = await axios.get(`${API_URL}/interview/report/${id}`, {
                withCredentials: true,
            });
            setSelectedReport(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load report details.");
        } finally {
            setLoadingReport(false);
        }
    };

    if (selectedReport) {
        return (
            <div>
                <InterviewReport
                    report={selectedReport}
                    onBack={() => setSelectedReport(null)}
                />
            </div>
        );
    }

    return (
        <div>
            <h1>Interview Reports</h1>
            <p>Review your previous AI interview performances and detailed feedback.</p>

            {error && <div className="error-banner">{error}</div>}

            {loading ? (
                <p>Loading your reports...</p>
            ) : interviews.length === 0 ? (
                <div className="dashboard-section">
                    <h3>No interviews yet</h3>
                    <p>Complete your first AI mock interview to see detailed scores and feedback here.</p>
                    <Link to="/interview" className="btn-primary-link">
                        Start Your First Interview
                    </Link>
                </div>
            ) : (
                <div className="report-list">
                    {interviews.map((report) => (
                        <div className="report-card" key={report._id}>
                            <div className="report-card-top">
                                <span className="badge badge-primary">{report.mode}</span>
                                <span
                                    className={`badge ${
                                        report.status === "Completed"
                                            ? "badge-excellent"
                                            : "badge-fair"
                                    }`}
                                >
                                    {report.status}
                                </span>
                            </div>
                            <h3>{report.role}</h3>
                            <p className="report-meta">
                                {report.experience} •{" "}
                                {new Date(report.createdAt).toLocaleDateString()}
                            </p>
                            <p className="report-card-score">
                                Score: <strong>{report.finalScore} / 10</strong>
                            </p>
                            <button
                                type="button"
                                disabled={loadingReport}
                                onClick={() => handleViewReport(report._id)}
                            >
                                {loadingReport ? "Loading..." : "View Report"}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Reports;

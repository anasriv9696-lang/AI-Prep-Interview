import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import StatCard from "../components/StatCard";
import API_URL from "../config/api";

function Dashboard() {
    const [stats, setStats] = useState({
        totalInterviews: 0,
        completedInterviews: 0,
        averageScore: 0,
        totalQuestionsAnswered: 0,
    });
    const [recent, setRecent] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const res = await axios.get(`${API_URL}/interview/my-interviews`, {
                    withCredentials: true,
                });
                if (res.data.stats) setStats(res.data.stats);
                setRecent((res.data.interviews || []).slice(0, 5));
            } catch {
                // keep default stats if fetch fails
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    return (
        <div>
            <h1>Dashboard</h1>
            <p>Track your interview preparation progress.</p>

            <div className="stats-grid">
                <StatCard
                    title="Interviews Completed"
                    value={loading ? "..." : stats.completedInterviews}
                    description={`${stats.totalInterviews} total sessions started`}
                />

                <StatCard
                    title="Average Score"
                    value={loading ? "..." : `${stats.averageScore}/10`}
                    description="Across completed interviews"
                />

                <StatCard
                    title="Questions Answered"
                    value={loading ? "..." : stats.totalQuestionsAnswered}
                    description="Evaluated by PrepAI"
                />

                <StatCard
                    title="Total Sessions"
                    value={loading ? "..." : stats.totalInterviews}
                    description="Technical & HR practice"
                />
            </div>

            <div className="dashboard-section">
                <h2>Start Practicing</h2>

                <div className="action-grid">
                    <Link to="/interview">Start AI Interview</Link>
                    <Link to="/reports">View Interview Reports</Link>
                    <Link to="/resume">Analyze Resume</Link>
                    <Link to="/coding">Practice Coding</Link>
                </div>
            </div>

            <div className="dashboard-section">
                <h2>Recent Activity</h2>
                {loading ? (
                    <p>Loading recent interviews...</p>
                ) : recent.length === 0 ? (
                    <p>
                        No interviews completed yet.{" "}
                        <Link to="/interview">Start your first AI interview!</Link>
                    </p>
                ) : (
                    <div className="recent-activity-list">
                        {recent.map((item) => (
                            <div className="recent-activity-row" key={item._id}>
                                <div>
                                    <strong>{item.role}</strong> ({item.mode}) —{" "}
                                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                                </div>
                                <div className="recent-activity-right">
                                    <span className="badge badge-primary">
                                        {item.finalScore}/10
                                    </span>
                                    <Link to="/reports">View</Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Dashboard;

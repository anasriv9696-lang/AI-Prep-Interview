import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import API_URL from "../config/api";
import { useAuth } from "../context/AuthContext";

function Profile() {
    const { user, setUser } = useAuth();
    const [name, setName] = useState(user?.name || "");
    const email = user?.email || "";
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    async function handleSave(event) {
        event.preventDefault();
        setSaving(true);
        setMessage("");
        setError("");

        try {
            const res = await axios.put(
                `${API_URL}/auth/profile`,
                { name },
                { withCredentials: true }
            );
            setUser(res.data.user);
            setMessage("Profile updated successfully!");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update profile.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div>
            <h1>My Profile</h1>
            <p>Manage your PrepAI account details.</p>

            <div className="dashboard-section" style={{ maxWidth: "560px" }}>
                <form className="profile-form" onSubmit={handleSave}>
                    <label>Full Name</label>
                    <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                    />

                    <label>Email</label>
                    <input type="email" value={email} disabled />

                    {user?.createdAt && (
                        <p className="report-meta">
                            Member since {new Date(user.createdAt).toLocaleDateString()}
                        </p>
                    )}

                    <button type="submit" disabled={saving}>
                        {saving ? "Saving..." : "Save Changes"}
                    </button>

                    {message && <p className="status-text">{message}</p>}
                    {error && <div className="error-banner">{error}</div>}
                </form>

                <div style={{ marginTop: "20px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <Link to="/interview" className="btn-primary-link">
                        Start AI Interview
                    </Link>
                    <Link to="/reports" className="btn-primary-link" style={{ background: "#202039" }}>
                        View My Reports
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default Profile;

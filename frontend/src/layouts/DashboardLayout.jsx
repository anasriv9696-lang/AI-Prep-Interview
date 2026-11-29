import { Outlet } from "react-router-dom";
import DashboardSidebar from "../components/DashboardSidebar";
import { useAuth } from "../context/AuthContext";

function DashboardLayout() {
    const { user } = useAuth();

    return (
        <div className="dashboard-layout">
            <DashboardSidebar />

            <main className="dashboard-main">
                <header className="dashboard-topbar">
                    <h3>AI Prep Interview</h3>
                    <p>Welcome back{user?.name ? `, ${user.name}` : ""}!</p>
                </header>

                <div className="dashboard-content">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

export default DashboardLayout;

import { useEffect, useState } from "react";
import { clearAuth, getCurrentUser, getSavedUser, getToken } from "./api/api.js";
import { Navbar } from "./components/Navbar.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { ChatPage } from "./pages/ChatPage.jsx";
import { AdminPage } from "./pages/AdminPage.jsx";

export default function App() {
    const [user, setUser] = useState(getSavedUser());
    const [activeTab, setActiveTab] = useState("chat");
    const [checkingAuth, setCheckingAuth] = useState(true);

    // Verify saved JWT token when app loads!!!
    useEffect(() => {
        async function verifySession() {
            const token = getToken();
            if (!token) {
                setCheckingAuth(false);
                return;
            }

            try {
                const data = await getCurrentUser();
                setUser(data.user);
            } catch {
                clearAuth();
                setUser(null);
            } finally {
                setCheckingAuth(false);
            }
        }

        verifySession();
    }, []);

    function handleLoginSuccess(loggedInUser) {
        setUser(loggedInUser);
        setActiveTab(loggedInUser.role === "admin" ? "admin" : "chat");
    }

    function handleLogout() {
        clearAuth();
        setUser(null);
        setActiveTab("chat");
    }

    if (checkingAuth) {
        return <div className="center-screen">Checking session...</div>;
    }

    if (!user) {
        return <LoginPage onLoginSuccess={handleLoginSuccess} />;
    }

    return (
        <div className="app-shell">
            <Navbar
                user={user}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                onLogout={handleLogout}
            />

            <main className="main-content">
                {activeTab === "admin" && user.role === "admin" ? (
                    <AdminPage />
                ) : (
                    <ChatPage />
                )}
            </main>
        </div>
    );
}

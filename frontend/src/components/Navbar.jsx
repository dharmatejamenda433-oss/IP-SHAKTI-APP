export function Navbar({ user, activeTab, setActiveTab, onLogout }) {
    return (
        <header className="navbar">
            <div className="navbar-brand">
                <span className="brand-dot" />
                <h1>IP-SHAKTI</h1>
                <span className="brand-tag">Patent &amp; IP RAG</span>
            </div>

            <nav className="navbar-links">
                <button
                    className={`nav-btn ${activeTab === "chat" ? "active" : ""}`}
                    onClick={() => setActiveTab("chat")}
                >
                    Ask AI
                </button>

                {user.role === "admin" && (
                    <button
                        className={`nav-btn ${activeTab === "admin" ? "active" : ""}`}
                        onClick={() => setActiveTab("admin")}
                    >
                        Admin Panel
                    </button>
                )}
            </nav>

            <div className="navbar-user">
                <span className="user-name">{user.name}</span>
                <span className={`role-badge ${user.role}`}>
                    {user.role.toUpperCase()}
                </span>
                <button className="logout-btn" onClick={onLogout}>
                    Logout
                </button>
            </div>
        </header>
    );
}

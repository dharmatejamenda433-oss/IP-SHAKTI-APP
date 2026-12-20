import { useState } from "react";
import { loginUser, registerUser, saveAuth } from "../api/api.js";

export function LoginPage({ onLoginSuccess }) {
    const [mode, setMode] = useState("login"); // "login" or "register"
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const data = mode === "login"
                ? await loginUser({ email, password })
                : await registerUser({ name, email, password });

            saveAuth(data.token, data.user);
            onLoginSuccess(data.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-hero">
                <div className="auth-logo">IP</div>
                <h1>IP-SHAKTI</h1>
                <p>Smart Patent Rules &amp; WIPO PCT Assistant</p>
            </div>

            <div className="auth-card">
                <div className="auth-tabs">
                    <button
                        type="button"
                        className={mode === "login" ? "active" : ""}
                        onClick={() => {
                            setMode("login");
                            setError("");
                        }}
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        className={mode === "register" ? "active" : ""}
                        onClick={() => {
                            setMode("register");
                            setError("");
                        }}
                    >
                        New User
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    {mode === "register" && (
                        <div className="form-group">
                            <label>Full Name</label>
                            <input
                                type="text"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                required
                            />
                        </div>
                    )}

                    <div className="form-group">
                        <label>Email Address</label>
                        <input
                            type="email"
                            placeholder="name@example.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && <div className="error-box">{error}</div>}

                    <button type="submit" className="primary-btn" disabled={loading}>
                        {loading
                            ? "Please wait..."
                            : mode === "login"
                                ? "Continue to IP-SHAKTI"
                                : "Create Account"}
                    </button>
                </form>

                <p className="auth-note">
                    Users can ask patent questions anytime. Admins sign in to upload and index new PDFs.
                </p>
            </div>
        </div>
    );
}

const API_URL = import.meta.env.VITE_API_URL || "";

// Save JWT token and user info in localStorage
export function saveAuth(token, user) {
    localStorage.setItem("ip_shakti_token", token);
    localStorage.setItem("ip_shakti_user", JSON.stringify(user));
}

export function getToken() {
    return localStorage.getItem("ip_shakti_token");
}

export function getSavedUser() {
    const raw = localStorage.getItem("ip_shakti_user");
    return raw ? JSON.parse(raw) : null;
}

export function clearAuth() {
    localStorage.removeItem("ip_shakti_token");
    localStorage.removeItem("ip_shakti_user");
}

// Helper for JSON API requests
async function request(endpoint, options = {}) {
    const token = getToken();
    const headers = { ...(options.headers || {}) };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || data.error || "Request failed");
    }

    return data;
}

// Auth API calls
export function registerUser({ name, email, password }) {
    return request("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
    });
}

export function loginUser({ email, password }) {
    return request("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
}

export function getCurrentUser() {
    return request("/auth/me");
}

// User Q&A API calls
export function askQuestion(input, chatId) {
    return request("/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, chatId }),
    });
}

export function getChatHistory() {
    return request("/ai/history");
}

export function deleteChatThread(chatId) {
    return request(`/ai/history/${encodeURIComponent(chatId)}`, {
        method: "DELETE",
    });
}

export function clearChatHistory() {
    return request("/ai/history", {
        method: "DELETE",
    });
}

// Admin PDF API calls
export function getPdfList() {
    return request("/pdf/list");
}

export function uploadPdf(file) {
    const formData = new FormData();
    formData.append("pdf", file);

    return request("/pdf/upload", {
        method: "POST",
        body: formData,
    });
}

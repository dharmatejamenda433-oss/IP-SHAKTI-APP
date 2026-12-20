import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
    askQuestion,
    clearChatHistory,
    deleteChatThread,
    getChatHistory,
} from "../api/api.js";

const SAMPLE_QUESTIONS = [
    {
        tag: "Rule 24B",
        title: "Examination Time Limit",
        question: "What is the time limit for request for examination under Rule 24B?",
    },
    {
        tag: "WIPO PCT",
        title: "PCT System Phases",
        question: "What are the main phases of the PCT system?",
    },
    {
        tag: "Rule 24C",
        title: "Expedited Examination",
        question: "What are the grounds for expedited examination under Rule 24C?",
    },
    {
        tag: "Rule 20",
        title: "National Phase Entry",
        question: "What is the time limit for national phase entry in India under Rule 20?",
    },
];

// Group flat Q&A records into ChatGPT-style chat threads
function groupHistoryIntoChats(history) {
    const map = new Map();

    for (const item of history) {
        const id = item.chatId || "default";
        if (!map.has(id)) {
            map.set(id, {
                chatId: id,
                title: item.title || item.question.slice(0, 50),
                messages: [],
            });
        }

        const thread = map.get(id);
        thread.messages.push({ role: "user", text: item.question });
        thread.messages.push({
            role: "assistant",
            text: item.answer,
            sources: item.sources || [],
        });
    }

    // Show newest chats at the top of the sidebar
    return Array.from(map.values()).reverse();
}

export function ChatPage() {
    const [chats, setChats] = useState([]);
    const [activeChatId, setActiveChatId] = useState(() => crypto.randomUUID());
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 768);
    const [error, setError] = useState("");

    const activeChat = chats.find(c => c.chatId === activeChatId);
    const messages = activeChat ? activeChat.messages : [];

    // Load saved chat threads from MongoDB on mount
    useEffect(() => {
        async function loadHistory() {
            try {
                const data = await getChatHistory();
                const grouped = groupHistoryIntoChats(data.history || []);
                setChats(grouped);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoadingHistory(false);
            }
        }

        loadHistory();
    }, []);

    function startNewChat() {
        setError("");
        setActiveChatId(crypto.randomUUID());
        if (window.innerWidth <= 768) {
            setSidebarOpen(false);
        }
    }

    async function sendQuestion(questionText) {
        const query = questionText.trim();
        if (!query || loading) return;

        const currentId = activeChatId;
        setError("");
        setInput("");
        setLoading(true);

        // Show user's message immediately in the active thread
        setChats(prev => {
            const exists = prev.some(c => c.chatId === currentId);
            if (exists) {
                return prev.map(c =>
                    c.chatId === currentId
                        ? { ...c, messages: [...c.messages, { role: "user", text: query }] }
                        : c
                );
            }
            return [
                {
                    chatId: currentId,
                    title: query.slice(0, 60),
                    messages: [{ role: "user", text: query }],
                },
                ...prev,
            ];
        });

        try {
            const data = await askQuestion(query, currentId);

            setChats(prev =>
                prev.map(c =>
                    c.chatId === currentId
                        ? {
                              ...c,
                              messages: [
                                  ...c.messages,
                                  {
                                      role: "assistant",
                                      text: data.ai,
                                      sources: data.sources || [],
                                  },
                              ],
                          }
                        : c
                )
            );
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleDeleteChat(e, chatIdToDelete) {
        e.stopPropagation();
        try {
            await deleteChatThread(chatIdToDelete);
            setChats(prev => prev.filter(c => c.chatId !== chatIdToDelete));
            if (activeChatId === chatIdToDelete) {
                setActiveChatId(crypto.randomUUID());
            }
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleClearAll() {
        try {
            await clearChatHistory();
            setChats([]);
            setActiveChatId(crypto.randomUUID());
        } catch (err) {
            setError(err.message);
        }
    }

    function handleSubmit(e) {
        e.preventDefault();
        sendQuestion(input);
    }

    return (
        <div className="chatgpt-shell">
            {sidebarOpen && (
                <div
                    className="sidebar-backdrop"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Left ChatGPT-style history sidebar / mobile drawer */}
            <aside className={`chat-sidebar ${sidebarOpen ? "open" : "closed"}`}>
                <div className="sidebar-header-row">
                    <button
                        type="button"
                        className="new-chat-btn"
                        onClick={startNewChat}
                    >
                        + New Chat
                    </button>
                    <button
                        type="button"
                        className="mobile-close-btn"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close menu"
                    >
                        ×
                    </button>
                </div>

                <div className="sidebar-section-title">Recent Chats</div>

                <div className="chat-history-list">
                    {loadingHistory ? (
                        <p className="sidebar-empty">Loading chats...</p>
                    ) : chats.length === 0 ? (
                        <p className="sidebar-empty">No saved chats yet</p>
                    ) : (
                        chats.map(chat => (
                            <div
                                key={chat.chatId}
                                className={`chat-history-item ${
                                    chat.chatId === activeChatId ? "active" : ""
                                }`}
                                onClick={() => {
                                    setError("");
                                    setActiveChatId(chat.chatId);
                                    if (window.innerWidth <= 768) {
                                        setSidebarOpen(false);
                                    }
                                }}
                                title={chat.title}
                            >
                                <span className="chat-item-title">{chat.title}</span>
                                <button
                                    type="button"
                                    className="delete-chat-btn"
                                    onClick={e => handleDeleteChat(e, chat.chatId)}
                                    title="Delete chat"
                                >
                                    ×
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {chats.length > 0 && (
                    <button
                        type="button"
                        className="clear-all-btn"
                        onClick={handleClearAll}
                        disabled={loading}
                    >
                        Clear All History
                    </button>
                )}
            </aside>

            {/* Main chat area */}
            <section className="chat-main">
                <div className="chat-topbar">
                    <button
                        type="button"
                        className="menu-toggle-btn"
                        onClick={() => setSidebarOpen(prev => !prev)}
                        aria-label="Toggle chat menu"
                    >
                        ☰
                    </button>
                    <span className="active-chat-heading">
                        {activeChat ? activeChat.title : "New Chat"}
                    </span>
                </div>

                <div className="chat-box">
                    {messages.length === 0 ? (
                        <div className="empty-chat">
                            <div className="welcome-banner">
                                <span className="banner-pill">Hybrid RAG · Qdrant + BM25</span>
                                <h2>Ask IP-SHAKTI Anything</h2>
                                <p>
                                    Instant answers grounded in Indian Patents Rules &amp; WIPO PCT documents.
                                </p>
                            </div>

                            <div className="sample-grid">
                                {SAMPLE_QUESTIONS.map((item, idx) => (
                                    <button
                                        key={idx}
                                        className="sample-tile"
                                        onClick={() => sendQuestion(item.question)}
                                    >
                                        <span className="tile-badge">{item.tag}</span>
                                        <strong>{item.title}</strong>
                                        <span className="tile-sub">{item.question}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="messages-list">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`message ${msg.role}`}>
                                    <div className="message-label">
                                        {msg.role === "user" ? "You" : "IP-SHAKTI"}
                                    </div>
                                    {msg.role === "assistant" ? (
                                        <div className="markdown-body">
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                {msg.text}
                                            </ReactMarkdown>
                                        </div>
                                    ) : (
                                        <div className="message-text">{msg.text}</div>
                                    )}

                                    {msg.sources && msg.sources.length > 0 && (
                                        <div className="sources-box">
                                            <span className="sources-title">Sources:</span>
                                            <div className="sources-chips">
                                                {msg.sources.map((src, i) => (
                                                    <span key={i} className="source-chip">
                                                        {src.source} (chunk {src.chunkIndex})
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}

                            {loading && (
                                <div className="message assistant">
                                    <div className="message-label">IP-SHAKTI</div>
                                    <div className="message-text muted">
                                        Searching documents and generating answer...
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {error && <div className="error-box">{error}</div>}

                <form onSubmit={handleSubmit} className="chat-input-form">
                    <input
                        type="text"
                        placeholder="Ask a question about patent rules or PCT..."
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        disabled={loading}
                    />
                    <button type="submit" className="primary-btn" disabled={loading || !input.trim()}>
                        {loading ? "Thinking..." : "Send"}
                    </button>
                </form>
            </section>
        </div>
    );
}

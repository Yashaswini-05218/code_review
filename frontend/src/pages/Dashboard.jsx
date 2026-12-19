
import { useState, useRef, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "../App.css";

const API_URL = "http://localhost:5000/api/reviews";

const languages = [
    "python", "javascript", "typescript", "java",
    "cpp", "c", "csharp", "go", "php", "html",
    "css", "sql", "json"
];

const editorLanguages = {
    python: "python",
    javascript: "javascript",
    typescript: "typescript",
    java: "java",
    cpp: "cpp",
    c: "c",
    csharp: "csharp",
    go: "go",
    php: "php",
    html: "html",
    css: "css",
    sql: "sql",
    json: "json"
};


function Dashboard() {
    const { user, token, logout } = useAuth();
    const navigate = useNavigate();
    const fileInput = useRef(null);

    // Review History states
    const [reviewHistory, setReviewHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState("");
    const [selectedHistoryReview, setSelectedHistoryReview] = useState(null);
    const [language, setLanguage] = useState("python");
    const [code, setCode] = useState(
`def calculate_total(price, quantity):
    total = price * quantity
    print("Total:", total)

calculate_total(100, 5)`
    );

    const [review, setReview] = useState(null);
    const [memory, setMemory] = useState(null);
    const [reviewId, setReviewId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("issues");
    const [copied, setCopied] = useState(false);

    // Fetch previous reviews from MongoDB
    const fetchReviewHistory = async () => {
        try {
            setHistoryLoading(true);
            setHistoryError("");

            const response = await fetch(
                `${API_URL}/history`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load history"
                );
            }

            setReviewHistory(data.reviews || []);

        } catch (error) {
            setHistoryError(error.message);
        } finally {
            setHistoryLoading(false);
        }
    };

    useEffect(() => {
        if (token) {
            fetchReviewHistory();
        }
    }, [token]);


    const handleLogout = () => {
        logout();
        navigate("/signin");
    };

    const handleFileUpload = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (file.size > 100 * 1024) {
            setError("File must be smaller than 100 KB.");
            event.target.value = "";
            return;
        }

        const allowedExtensions =
            /\.(py|js|jsx|ts|tsx|java|cpp|c|h|cs|go|php|html|css|sql|json)$/i;

        if (!allowedExtensions.test(file.name)) {
            setError("Unsupported file type. Upload a source-code file.");
            event.target.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            const content = String(reader.result || "");

            if (content.length > 30000) {
                setError("Code exceeds the 30,000 character limit.");
                return;
            }

            setCode(content);
            setReview(null);
            setError("");

            const extension = file.name.split(".").pop().toLowerCase();

            const extensionLanguages = {
                py: "python",
                js: "javascript",
                jsx: "javascript",
                ts: "typescript",
                tsx: "typescript",
                java: "java",
                cpp: "cpp",
                c: "c",
                h: "c",
                cs: "csharp",
                go: "go",
                php: "php",
                html: "html",
                css: "css",
                sql: "sql",
                json: "json"
            };

            setLanguage(extensionLanguages[extension] || "python");
        };

        reader.onerror = () => {
            setError("Unable to read the selected file.");
        };

        reader.readAsText(file);
        event.target.value = "";
    };

    const handleReview = async () => {
        if (!code.trim()) {
            setError("Please enter or upload source code.");
            return;
        }

        if (code.length > 30000) {
            setError("Code exceeds the 30,000 character limit.");
            return;
        }

        if (!token) {
            navigate("/signin");
            return;
        }

        setLoading(true);
        setError("");
        setReview(null);
        setMemory(null);
        setReviewId(null);

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    code,
                    language
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || data.error || "Code review failed."
                );
            }

            setReview(data.review);
            setMemory(data.memory);
            setReviewId(data.reviewId);

            // Automatically display corrected code after review.
            setActiveTab("corrected");

        } catch (err) {
            setError(err.message || "Unable to connect to the review server.");
        } finally {
            setLoading(false);
        }
    };

    const copyCorrectedCode = async () => {
        try {
            const correctedCode = review?.correctedCode;

            if (!correctedCode) {
                setError("No corrected code is available to copy.");
                return;
            }

            await navigator.clipboard.writeText(correctedCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);

        } catch {
            setError("Unable to copy code. Please copy it manually.");
        }
    };

    const issueCount = review?.issues?.length || 0;

    const criticalCount = review?.issues?.filter(
        issue => issue.severity === "Critical"
    ).length || 0;

    const highCount = review?.issues?.filter(
        issue => issue.severity === "High"
    ).length || 0;

    return (
        <div className="dashboard-layout">

            {/* SIDEBAR */}
            <aside className="sidebar">

                <div className="brand">
                    <div className="brand-icon">DR</div>
                    <span>DevReview <b>AI</b></span>
                </div>

                <div className="sidebar-label">WORKSPACE</div>

                <button className="nav-item active">
                    <span>▦</span> Dashboard
                </button>

                <button
                    className="nav-item"
                    onClick={() => {
                        setCode("");
                        setReview(null);
                        setMemory(null);
                        setReviewId(null);
                        setError("");
                    }}
                >
                    <span>⌘</span> New Review
                </button>

                <button
    className="nav-item"
    onClick={() => {
        fetchReviewHistory();
        setError("");
        setReview(null);
        setActiveTab("history");
    }}
>
    <span>◷</span> Review History
</button>

                <div className="sidebar-label">ACCOUNT</div>

                <div className="sidebar-user">
                    <div className="avatar">
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div className="user-info">
                        <strong>{user?.name || "User"}</strong>
                        <small>{user?.email || ""}</small>
                    </div>
                </div>

                <button className="nav-item logout-button" onClick={handleLogout}>
                    <span>↪</span> Logout
                </button>

                <div className="sidebar-bottom">
                    <span className="online-dot"></span>
                    AI services workspace
                </div>

            </aside>

            {/* MAIN CONTENT */}
            <main className="dashboard-main">

                <header className="dashboard-header">
                    <div>
                        <h1>Dashboard</h1>
                        <p>Welcome back, {user?.name || "Developer"}!</p>
                    </div>

                    <div className="header-status">
                        <span className="online-dot"></span>
                        System ready
                    </div>
                </header>

                {/* STATISTICS */}
                <section className="stats-grid">

                    <div className="stat-card">
                        <div className="stat-icon purple">⌘</div>
                        <div>
                            <span>Issues in current review</span>
                            <h2>{review ? issueCount : "—"}</h2>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon red">!</div>
                        <div>
                            <span>Critical issues</span>
                            <h2>{review ? criticalCount : "—"}</h2>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon orange">↑</div>
                        <div>
                            <span>High severity</span>
                            <h2>{review ? highCount : "—"}</h2>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon green">✦</div>
                        <div>
                            <span>Hindsight memories</span>
                            <h2>{memory ? memory.memoriesRetrieved : "—"}</h2>
                        </div>
                    </div>

                </section>

                {/* CODE REVIEW WORKSPACE */}
                <section className="workspace-card">

                    <div className="workspace-heading">
                        <div>
                            <h2>Code Review Workspace</h2>
                            <p>Submit your source code for intelligent AI analysis.</p>
                        </div>

                        <span className="ai-badge">✦ AI POWERED</span>
                    </div>

                    <div className="editor-toolbar">

                        <div className="language-control">
                            <label>Language</label>

                            <select
                                value={language}
                                onChange={(e) => setLanguage(e.target.value)}
                            >
                                {languages.map(item => (
                                    <option key={item} value={item}>
                                        {item.charAt(0).toUpperCase() + item.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="editor-actions">
                            <button
                                className="upload-button"
                                onClick={() => fileInput.current?.click()}
                            >
                                ↑ Upload File
                            </button>

                            <input
                                ref={fileInput}
                                type="file"
                                accept=".py,.js,.jsx,.ts,.tsx,.java,.cpp,.c,.h,.cs,.go,.php,.html,.css,.sql,.json"
                                hidden
                                onChange={handleFileUpload}
                            />
                        </div>

                    </div>

                    <div className="editor-container">
                        <Editor
                            height="390px"
                            language={editorLanguages[language]}
                            theme="vs-dark"
                            value={code}
                            onChange={(value) => setCode(value || "")}
                            options={{
                                minimap: { enabled: false },
                                fontSize: 14,
                                automaticLayout: true,
                                scrollBeyondLastLine: false,
                                wordWrap: "on",
                                padding: { top: 16 },
                                lineNumbers: "on"
                            }}
                        />
                    </div>

                    <div className="editor-footer">
                        <span>
                            {code.length.toLocaleString()} / 30,000 characters
                        </span>

                        <button
                            className="review-button"
                            onClick={handleReview}
                            disabled={loading}
                        >
                            {loading ? "Analyzing your code..." : "✦ Review Code"}
                        </button>
                    </div>

                    {loading && (
                        <div className="loading-message">
                            <span className="loading-spinner"></span>
                            Groq is analyzing your code and Hindsight is
                            retrieving previous debugging experiences...
                        </div>
                    )}

                    {error && (
                        <div className="dashboard-error">
                            {error}
                        </div>
                    )}

                </section>
              
{/* REVIEW HISTORY */}
{activeTab === "history" && (
    <section className="results-card">
        <div className="results-heading">
            <div>
                <h2>Review History</h2>
                <p>Your previous AI code reviews.</p>
            </div>

            <button onClick={fetchReviewHistory}>
                Refresh
            </button>
        </div>

        {historyLoading && (
            <p>Loading your review history...</p>
        )}

        {historyError && (
            <div className="dashboard-error">
                {historyError}
            </div>
        )}

        {!historyLoading && !historyError &&
            reviewHistory.length === 0 && (
                <p className="empty-result">
                    No previous reviews found.
                </p>
        )}

        {!historyLoading && reviewHistory.length > 0 && (
            <div className="issues-list">
                {reviewHistory.map((item) => (
                    <article
    className="issue-item history-item"
    key={item._id}
    onClick={() => {
    console.log("SELECTED HISTORY REVIEW:", item);

    setSelectedHistoryReview(item);
    setActiveTab("history-detail");
}}
>
                        <div className="issue-top">
                            <h3>
                                {item.language.toUpperCase()} Review
                            </h3>

                            <span className={
                                item.overallStatus === "no_issues"
                                    ? "status-success"
                                    : "status-warning"
                            }>
                                {item.overallStatus === "no_issues"
                                    ? "No issues"
                                    : "Issues found"}
                            </span>
                        </div>

                        <p>{item.summary}</p>

                        <small>
                            {new Date(item.createdAt).toLocaleString()}
                        </small>
                        <p className="history-open-label">
    Click to view full review →
</p>
                    </article>
                    
                ))}
            </div>
        )}
    </section>
)}

                {/* AI REVIEW RESULTS */}

{/* SELECTED HISTORY REVIEW DETAILS */}
{activeTab === "history-detail" && selectedHistoryReview && (
    <section className="results-card">

        <div className="results-heading">
            <div>
                <h2>Previous Code Review</h2>
                <p>{selectedHistoryReview.summary}</p>
            </div>

            <button
                onClick={() => {
                    setSelectedHistoryReview(null);
                    setActiveTab("history");
                }}
            >
                ← Back to History
            </button>
        </div>

        <div className="review-meta">
            <span>
                Language: {selectedHistoryReview.language}
            </span>

            <span>
                Date: {new Date(
                    selectedHistoryReview.createdAt
                ).toLocaleString()}
            </span>
        </div>

        <h3>Original Submitted Code</h3>
        <Editor
            height="300px"
            language={
                editorLanguages[selectedHistoryReview.language] || "plaintext"
            }
            theme="vs-dark"
            value={selectedHistoryReview.code || ""}
            options={{
                readOnly: true,
                minimap: { enabled: false },
                automaticLayout: true,
                fontSize: 13,
                wordWrap: "on"
            }}
        />

        <h3>Detected Issues</h3>

        {selectedHistoryReview.issues?.length > 0 ? (
            selectedHistoryReview.issues.map((issue, index) => (
                <article className="issue-item" key={index}>
                    <div className="issue-top">
                        <h3>{issue.title}</h3>
                        <span className={
                            `severity ${issue.severity?.toLowerCase()}`
                        }>
                            {issue.severity}
                        </span>
                    </div>

                    <p>{issue.description}</p>

                    <div className="issue-detail">
                        <strong>Root Cause</strong>
                        <p>{issue.rootCause}</p>
                    </div>

                    <div className="issue-detail">
                        <strong>Suggested Fix</strong>
                        <p>{issue.suggestion}</p>
                    </div>
                </article>
            ))
        ) : (
            <p>No issues were detected.</p>
        )}

        <h3>Corrected Code</h3>

        <Editor
            height="350px"
            language={
                editorLanguages[selectedHistoryReview.language] || "plaintext"
            }
            theme="vs-dark"
            value={selectedHistoryReview.correctedCode || ""}
            options={{
                readOnly: true,
                minimap: { enabled: false },
                automaticLayout: true,
                fontSize: 13,
                wordWrap: "on"
            }}
        />

        <h3>AI Explanation</h3>
        <div className="text-result">
            {selectedHistoryReview.explanation ||
                "No explanation available."}
        </div>

        <h3>Best Practices</h3>

        {selectedHistoryReview.bestPractices?.length > 0 ? (
            <ul>
                {selectedHistoryReview.bestPractices.map((practice, index) => (
                    <li key={index}>{practice}</li>
                ))}
            </ul>
        ) : (
            <p>No additional recommendations.</p>
        )}

    </section>
)}

                {review && (
                    <section className="results-card">

                        <div className="results-heading">
                            <div>
                                <h2>AI Review Results</h2>
                                <p>{review.summary}</p>
                            </div>

                            <span className={
                                review.overallStatus === "no_issues"
                                    ? "status-success"
                                    : "status-warning"
                            }>
                                {review.overallStatus === "no_issues"
                                    ? "✓ No issues"
                                    : "⚠ Issues found"}
                            </span>
                        </div>

                        <div className="review-meta">
                            <span>Review ID: {reviewId}</span>

                            <span>
                                Hindsight: {memory?.memorySaved
                                    ? "Experience saved"
                                    : "Experience not saved"}
                            </span>
                        </div>

                        <div className="results-tabs">

                            <button
                                className={activeTab === "issues" ? "selected" : ""}
                                onClick={() => setActiveTab("issues")}
                            >
                                Issues ({issueCount})
                            </button>

                            <button
                                className={activeTab === "corrected" ? "selected" : ""}
                                onClick={() => setActiveTab("corrected")}
                            >
                                Corrected Code
                            </button>

                            <button
                                className={activeTab === "explanation" ? "selected" : ""}
                                onClick={() => setActiveTab("explanation")}
                            >
                                Explanation
                            </button>

                            <button
                                className={activeTab === "practices" ? "selected" : ""}
                                onClick={() => setActiveTab("practices")}
                            >
                                Best Practices
                            </button>

                        </div>

                        {/* ISSUES TAB */}
                        {activeTab === "issues" && (
                            <div className="issues-list">
                                {issueCount === 0 ? (
                                    <p className="empty-result">
                                        No issues were detected in this submission.
                                    </p>
                                ) : (
                                    review.issues.map((issue, index) => (
                                        <article className="issue-item" key={index}>
                                            <div className="issue-top">
                                                <h3>{issue.title}</h3>

                                                <span className={
                                                    `severity ${issue.severity?.toLowerCase()}`
                                                }>
                                                    {issue.severity}
                                                </span>
                                            </div>

                                            <div className="issue-category">
                                                {issue.category} · Line {issue.line ?? "N/A"}
                                            </div>

                                            <p>{issue.description}</p>

                                            <div className="issue-detail">
                                                <strong>Root cause</strong>
                                                <p>{issue.rootCause}</p>
                                            </div>

                                            <div className="issue-detail">
                                                <strong>Suggested fix</strong>
                                                <p>{issue.suggestion}</p>
                                            </div>
                                        </article>
                                    ))
                                )}
                            </div>
                        )}

                        {/* CORRECTED CODE TAB */}
                        {activeTab === "corrected" && (
                            <div className="corrected-panel">

                                <div className="corrected-toolbar">
                                    <strong>Corrected source code</strong>

                                    <button onClick={copyCorrectedCode}>
                                        {copied ? "Copied!" : "Copy Code"}
                                    </button>
                                </div>

                                {review.correctedCode ? (
                                    <Editor
                                        height="400px"
                                        language={editorLanguages[language]}
                                        theme="vs-dark"
                                        value={review.correctedCode}
                                        options={{
                                            readOnly: true,
                                            minimap: { enabled: false },
                                            fontSize: 14,
                                            automaticLayout: true,
                                            wordWrap: "on",
                                            scrollBeyondLastLine: false,
                                            lineNumbers: "on"
                                        }}
                                    />
                                ) : (
                                    <p className="empty-result">
                                        The AI did not return corrected code.
                                    </p>
                                )}

                            </div>
                        )}

                        {/* EXPLANATION TAB */}
                        {activeTab === "explanation" && (
                            <div className="text-result">
                                {review.explanation || "No explanation provided."}
                            </div>
                        )}

                        {/* BEST PRACTICES TAB */}
                        {activeTab === "practices" && (
                            <div className="text-result">
                                {review.bestPractices?.length ? (
                                    <ul>
                                        {review.bestPractices.map((item, index) => (
                                            <li key={index}>{item}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    "No additional recommendations."
                                )}
                            </div>
                        )}

                        <div className="memory-result">
                            <strong>✦ Hindsight Memory</strong>

                            <p>
                                Retrieved {memory?.memoriesRetrieved || 0} previous
                                experiences. Memory used by AI:{" "}
                                {review.memoryUsed ? "Yes" : "No"}.
                            </p>
                        </div>

                    </section>
                )}

                <footer className="dashboard-footer">
                    DevReview AI · Intelligent Code Review Assistant
                </footer>

            </main>
        </div>
    );
}

export default Dashboard;

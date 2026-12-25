import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

export default function MyResults() {
    const navigate = useNavigate();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        loadResults();
    }, []);

    const loadResults = async () => {
        try {
            const response = await fetch(`${API}/attempts/my-results`, {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Results load nahi huay.");
            }

            setResults(Array.isArray(data) ? data : data.results || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <h1>My Quiz Results</h1>
                <p>Check your performance and completed quizzes.</p>
            </div>

            <div style={styles.content}>
                {loading && <p>Loading your results...</p>}

                {error && <p style={{ color: "red" }}>{error}</p>}

                {!loading && !error && results.length === 0 && (
                    <div style={styles.empty}>
                        <h2>No Results Yet!</h2>
                        <p>You haven't completed any quizzes.</p>
                        <button
                            style={styles.button}
                            onClick={() => navigate("/student-dashboard")}
                        >
                            Explore Quizzes
                        </button>
                    </div>
                )}

                {!loading && !error && results.length > 0 && (
                    <>
                        <h2>Completed Quizzes ({results.length})</h2>

                        <div style={styles.grid}>
                            {results.map((result) => {
                                const score = Number(result.score || 0);
                                const total = Number(result.total_questions || 0);
                                const percentage = total > 0
                                    ? Math.round((score / total) * 100)
                                    : 0;

                                return (
                                    <div key={result.id} style={styles.card}>
                                        <h3>{result.quiz_title || "Quiz"}</h3>

                                        <div style={styles.score}>
                                            {score} / {total}
                                        </div>

                                        <p>Obtained Marks</p>

                                        <div style={styles.progressBackground}>
                                            <div
                                                style={{
                                                    ...styles.progress,
                                                    width: `${Math.min(percentage, 100)}%`
                                                }}
                                            />
                                        </div>

                                        <h2>{percentage}%</h2>

                                        <p>
                                            <strong>Submitted:</strong>{" "}
                                            {result.submit_time
                                                ? new Date(result.submit_time).toLocaleString()
                                                : "N/A"}
                                        </p>

                                        <span style={styles.status}>
                                            Completed
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}

                <button
                    style={styles.backButton}
                    onClick={() => navigate("/student-dashboard")}
                >
                    Back to Dashboard
                </button>
            </div>
        </div>
    );
}

const styles = {
    page: {
        minHeight: "100vh",
        background: "#fffdf5",
        color: "#51434a",
        padding: "35px 20px"
    },
    header: {
        background: "#f8e6a0",
        padding: "28px",
        borderRadius: "18px",
        maxWidth: "1000px",
        margin: "auto"
    },
    content: {
        maxWidth: "1000px",
        margin: "30px auto"
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: "20px",
        marginTop: "20px"
    },
    card: {
        background: "#f8cbd8",
        padding: "24px",
        borderRadius: "16px",
        boxShadow: "0 4px 12px #00000012"
    },
    score: {
        fontSize: "32px",
        fontWeight: "bold",
        marginTop: "20px"
    },
    progressBackground: {
        height: "12px",
        background: "#fffdf5",
        borderRadius: "10px",
        overflow: "hidden",
        marginTop: "15px"
    },
    progress: {
        height: "100%",
        background: "#d89a36",
        borderRadius: "10px"
    },
    status: {
        display: "inline-block",
        background: "#fffdf5",
        padding: "8px 14px",
        borderRadius: "20px",
        marginTop: "10px",
        fontWeight: "bold"
    },
    button: {
        background: "#e99db5",
        border: "none",
        padding: "12px 20px",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "bold"
    },
    backButton: {
        background: "#e8c967",
        border: "none",
        padding: "13px 22px",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "bold",
        marginTop: "25px"
    },
    empty: {
        background: "#f8cbd8",
        padding: "30px",
        borderRadius: "16px",
        textAlign: "center"
    }
};
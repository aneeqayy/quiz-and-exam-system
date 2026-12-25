
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000/api";

export default function StudentDashboard() {
    const navigate = useNavigate();

    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const token = localStorage.getItem("token");

    let user = {};
    try {
        user = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
        user = {};
    }

    useEffect(() => {
        loadQuizzes();
    }, []);

    const loadQuizzes = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API}/quizzes`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const text = await response.text();

            let data;

            try {
                data = JSON.parse(text);
            } catch {
                throw new Error(
                    "Backend returned HTML instead of JSON. Check backend API route."
                );
            }

            if (!response.ok) {
                throw new Error(data.message || "Unable to load quizzes");
            }

            const quizList = Array.isArray(data)
                ? data
                : data.quizzes || [];

            setQuizzes(quizList);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const startQuiz = async (quizId) => {
        try {
            const response = await fetch(
                `${API}/attempts/${quizId}/start`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const text = await response.text();

            let data;

            try {
                data = JSON.parse(text);
            } catch {
                throw new Error("Backend returned HTML instead of JSON.");
            }

            if (!response.ok) {
                throw new Error(data.message || "Could not start quiz");
            }

            navigate(`/attempt/${data.attemptId}`);

        } catch (err) {
            alert(err.message);
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <h1>Student Dashboard 🎓</h1>
                <p>Welcome, {user.name || "Student"}!</p>
                <p>Choose a quiz and test your knowledge.</p>
            </div>

            <h2>Available Quizzes</h2>

            {loading && <p>Loading quizzes...</p>}

            {error && (
                <p style={{ color: "red" }}>
                    {error}
                </p>
            )}

            {!loading && !error && quizzes.length === 0 && (
                <p>No quizzes available right now.</p>
            )}

            <div style={styles.grid}>
                {quizzes.map((quiz) => (
                    <div key={quiz.id} style={styles.card}>
                        <h3>{quiz.title}</h3>

                        <p>
                            <strong>Type:</strong>{" "}
                            {quiz.type || "quiz"}
                        </p>

                        <p>
                            <strong>Subject:</strong>{" "}
                            {quiz.subject_name || "General"}
                        </p>

                        <p>
                            <strong>Teacher:</strong>{" "}
                            {quiz.teacher_name || "Teacher"}
                        </p>

                        <p>
                            <strong>Questions:</strong>{" "}
                            {quiz.total_questions || 0}
                        </p>

                        <p>
                            <strong>Time:</strong>{" "}
                            {quiz.time_limit_minutes} minutes
                        </p>

                        <button
                            style={styles.button}
                            onClick={() => startQuiz(quiz.id)}
                        >
                            Start Quiz
                        </button>
                    </div>
                ))}
            </div>

            <button
                style={styles.resultButton}
                onClick={() => navigate("/my-results")}
            >
                View My Results
            </button>
        </div>
    );
}

const styles = {
    page: {
        minHeight: "100vh",
        padding: "35px",
        background: "#fffdf5",
        color: "#51434a"
    },

    header: {
        background: "#f8e6a0",
        padding: "25px",
        borderRadius: "18px",
        marginBottom: "30px"
    },

    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
        gap: "20px",
        marginTop: "20px"
    },

    card: {
        background: "#f8cbd8",
        padding: "22px",
        borderRadius: "16px",
        boxShadow: "0 4px 12px #00000012"
    },

    button: {
        background: "#e99db5",
        color: "#51434a",
        border: "none",
        padding: "12px 20px",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "bold",
        marginTop: "10px"
    },

    resultButton: {
        background: "#e8c967",
        color: "#51434a",
        border: "none",
        padding: "13px 22px",
        borderRadius: "10px",
        cursor: "pointer",
        marginTop: "30px",
        fontWeight: "bold"
    }
};

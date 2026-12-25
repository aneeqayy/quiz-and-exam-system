
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API = "http://localhost:5000/api";

export default function QuizAttempt() {
    const { attemptId } = useParams();
    const navigate = useNavigate();

    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const submittedRef = useRef(false);
    const token = localStorage.getItem("token");

    useEffect(() => {
        loadQuestions();
    }, [attemptId]);

    const loadQuestions = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API}/attempts/${attemptId}`,
                {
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
                throw new Error(
                    data.message || "Questions load nahi ho sake."
                );
            }

            setQuestions(data.questions || []);

            setTimeLeft(
                Number(data.remainingSeconds || 0)
            );

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const submitQuiz = async () => {
        if (submittedRef.current) return;

        submittedRef.current = true;
        setSubmitting(true);

        const formattedAnswers = Object.entries(answers).map(
            ([questionId, optionId]) => ({
                questionId: Number(questionId),
                optionId: Number(optionId)
            })
        );

        try {
            const response = await fetch(
                `${API}/attempts/${attemptId}/submit`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        answers: formattedAnswers
                    })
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
                throw new Error(
                    data.message || "Quiz submit nahi hua."
                );
            }

            alert("Quiz successfully submitted!");
            navigate("/my-results");

        } catch (err) {
            submittedRef.current = false;
            setSubmitting(false);
            alert(err.message);
        }
    };

    useEffect(() => {
        if (loading || submitting || timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft(previous => {
                if (previous <= 1) {
                    clearInterval(timer);
                    return 0;
                }

                return previous - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [loading, submitting, timeLeft]);

    useEffect(() => {
        if (
            !loading &&
            timeLeft === 0 &&
            questions.length > 0
        ) {
            submitQuiz();
        }
    }, [timeLeft, loading, questions.length]);

    const selectAnswer = (questionId, optionId) => {
        setAnswers(previous => ({
            ...previous,
            [questionId]: optionId
        }));
    };

    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
    };

    if (loading) {
        return <div style={styles.center}>Loading quiz...</div>;
    }

    if (error) {
        return <div style={styles.center}>Error: {error}</div>;
    }

    if (questions.length === 0) {
        return <div style={styles.center}>No questions found.</div>;
    }

    const question = questions[currentIndex];

    return (
        <div style={styles.page}>
            <div style={styles.header}>
                <h1>Quiz Examination</h1>

                <div style={styles.timer}>
                    <span>Time Remaining</span>
                    <strong>{formatTime(timeLeft)}</strong>
                </div>
            </div>

            <div style={styles.progress}>
                Question {currentIndex + 1} of {questions.length}
            </div>

            <div style={styles.card}>
                <h2>
                    {question.question_text ||
                        question.question ||
                        question.text}
                </h2>

                <div style={styles.options}>
                    {(question.options || []).map(option => (
                        <label
                            key={option.id}
                            style={{
                                ...styles.option,
                                background:
                                    answers[question.id] === option.id
                                        ? "#f8cbd8"
                                        : "#fffdf5"
                            }}
                        >
                            <input
                                type="radio"
                                name={`question-${question.id}`}
                                checked={
                                    answers[question.id] === option.id
                                }
                                onChange={() =>
                                    selectAnswer(question.id, option.id)
                                }
                            />

                            {option.text || option.option_text}
                        </label>
                    ))}
                </div>

                <div style={styles.navigation}>
                    <button
                        style={styles.secondaryButton}
                        disabled={currentIndex === 0}
                        onClick={() =>
                            setCurrentIndex(currentIndex - 1)
                        }
                    >
                        Previous
                    </button>

                    {currentIndex < questions.length - 1 ? (
                        <button
                            style={styles.primaryButton}
                            onClick={() =>
                                setCurrentIndex(currentIndex + 1)
                            }
                        >
                            Next Question
                        </button>
                    ) : (
                        <button
                            style={styles.submitButton}
                            disabled={submitting}
                            onClick={() => {
                                if (
                                    window.confirm(
                                        "Are you sure you want to submit?"
                                    )
                                ) {
                                    submitQuiz();
                                }
                            }}
                        >
                            {submitting ? "Submitting..." : "Submit Quiz"}
                        </button>
                    )}
                </div>
            </div>

            <p style={styles.note}>
                Selected answers: {Object.keys(answers).length} / {questions.length}
            </p>
        </div>
    );
}

const styles = {
    page: {
        minHeight: "100vh",
        padding: "35px 20px",
        background: "#fffdf5",
        color: "#51434a"
    },

    header: {
        maxWidth: "850px",
        margin: "auto",
        background: "#f8e6a0",
        borderRadius: "18px",
        padding: "22px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "15px"
    },

    timer: {
        background: "#f8cbd8",
        padding: "12px 20px",
        borderRadius: "12px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "5px"
    },

    progress: {
        maxWidth: "850px",
        margin: "25px auto 12px",
        fontWeight: "bold"
    },

    card: {
        maxWidth: "850px",
        margin: "auto",
        padding: "30px",
        background: "white",
        borderRadius: "18px",
        boxShadow: "0 4px 15px #00000012"
    },

    options: {
        display: "grid",
        gap: "14px",
        marginTop: "25px"
    },

    option: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "16px",
        border: "1px solid #e8c967",
        borderRadius: "12px",
        cursor: "pointer"
    },

    navigation: {
        display: "flex",
        justifyContent: "space-between",
        gap: "12px",
        marginTop: "30px",
        flexWrap: "wrap"
    },

    primaryButton: {
        background: "#e99db5",
        color: "#51434a",
        border: "none",
        padding: "13px 22px",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "bold"
    },

    secondaryButton: {
        background: "#f8e6a0",
        color: "#51434a",
        border: "none",
        padding: "13px 22px",
        borderRadius: "10px",
        cursor: "pointer"
    },

    submitButton: {
        background: "#e8c967",
        color: "#51434a",
        border: "none",
        padding: "13px 22px",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "bold"
    },

    note: {
        textAlign: "center",
        marginTop: "20px"
    },

    center: {
        padding: "50px",
        textAlign: "center"
    }
};


import React, { useState, useEffect, createContext, useContext } from "react";
import {
    BrowserRouter,
    Routes,
    Route,
    Link,
    Navigate,
    useNavigate
} from "react-router-dom";

import "./App.css";
import StudentDashboard from "./StudentDashboard";
import QuizAttempt from "./QuizAttempt";
import MyResults from "./MyResults";

const API = "http://localhost:5000/api";
const LoginContext = createContext(null);

function getToken() {
    return localStorage.getItem("token");
}

async function apiRequest(url, options = {}) {
    const response = await fetch(`${API}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

function Navbar() {
    const { loggedIn, setLoggedIn, user } = useContext(LoginContext);
    const navigate = useNavigate();

    function logout() {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setLoggedIn(false);
        navigate("/login");
    }

    if (!loggedIn) return null;

    return (
        <nav className="navbar">
            <h2>Quiz<span>Master</span></h2>
            <div>
                {user?.role === "student" ? (
                    <>
                        <Link to="/student-dashboard">Dashboard</Link>
                        <Link to="/my-results">My Results</Link>
                    </>
                ) : (
                    <>
                        <Link to="/questions">Question Bank</Link>
                        <Link to="/subjects">Subjects</Link>
                        <Link to="/quizzes">Manage Quizzes</Link>
                    </>
                )}
                <button onClick={logout}>Logout</button>
            </div>
        </nav>
    );
}

function ProtectedRoute({ children, roles }) {
    const { loggedIn, user } = useContext(LoginContext);

    if (!loggedIn) return <Navigate to="/login" replace />;

    if (roles && !roles.includes(user?.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
}

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loginRole, setLoginRole] = useState("student");

    const { setLoggedIn, setUser } = useContext(LoginContext);
    const navigate = useNavigate();

    async function handleLogin(e) {
        e.preventDefault();

        try {
            const data = await apiRequest("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password })
            });

            if (data.user.role !== loginRole) {
                alert(`This account is not registered as a ${loginRole}.`);
                return;
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            setUser(data.user);
            setLoggedIn(true);

            navigate(
                loginRole === "student"
                    ? "/student-dashboard"
                    : "/questions"
            );
        } catch (error) {
            alert(error.message);
        }
    }

    return (
        <div className="auth-container">
            <div className="form-box login-box">
                <h2>Welcome to QuizMaster!</h2>
                <p>Select your account type to continue</p>

                <div className="login-options">
                    <button
                        type="button"
                        className={loginRole === "student" ? "selected-login" : ""}
                        onClick={() => setLoginRole("student")}
                    >
                        🎓 Student Login
                    </button>

                    <button
                        type="button"
                        className={loginRole === "teacher" ? "selected-login" : ""}
                        onClick={() => setLoginRole("teacher")}
                    >
                        👩‍🏫 Teacher Login
                    </button>
                </div>

                <h3>
                    {loginRole === "student" ? "Student Sign In" : "Teacher Sign In"}
                </h3>

                <form onSubmit={handleLogin}>
                    <input
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit">
                        Login as {loginRole === "student" ? "Student" : "Teacher"}
                    </button>
                </form>

                <p>
                    Don't have an account? <Link to="/register">Register Here</Link>
                </p>
            </div>
        </div>
    );
}

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("student");
    const navigate = useNavigate();

    async function handleRegister(e) {
        e.preventDefault();

        try {
            await apiRequest("/auth/register", {
                method: "POST",
                body: JSON.stringify({ name, email, password, role })
            });

            alert("Registration successful! Please login.");
            navigate("/login");
        } catch (error) {
            alert(error.message);
        }
    }

    return (
        <div className="auth-container">
            <div className="form-box">
                <h2>Create Your Account</h2>

                <form onSubmit={handleRegister}>
                    <input
                        placeholder="Full Name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                    />

                    <input
                        type="email"
                        placeholder="Email Address"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password (minimum 6 characters)"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        minLength="6"
                        required
                    />

                    <label>Select Account Type</label>
                    <select value={role} onChange={e => setRole(e.target.value)}>
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                    </select>

                    <button type="submit">Register</button>
                </form>

                <p>
                    Already have an account? <Link to="/login">Login</Link>
                </p>
            </div>
        </div>
    );
}

function Subjects() {
    const [subjects, setSubjects] = useState([]);
    const [name, setName] = useState("");

    async function loadSubjects() {
        try {
            const data = await apiRequest("/subjects");
            setSubjects(Array.isArray(data) ? data : data.subjects || []);
        } catch (error) {
            alert(error.message);
        }
    }

    useEffect(() => {
        loadSubjects();
    }, []);

    async function addSubject(e) {
        e.preventDefault();

        try {
            await apiRequest("/subjects", {
                method: "POST",
                body: JSON.stringify({ name })
            });

            setName("");
            loadSubjects();
        } catch (error) {
            alert(error.message);
        }
    }

    async function deleteSubject(id) {
        if (!window.confirm("Delete this subject?")) return;

        try {
            await apiRequest(`/subjects/${id}`, { method: "DELETE" });
            loadSubjects();
        } catch (error) {
            alert(error.message);
        }
    }

    return (
        <main className="page">
            <h1>Manage Subjects</h1>

            <form onSubmit={addSubject} className="filter-box">
                <input
                    placeholder="Enter subject name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                />
                <button type="submit">Add Subject</button>
            </form>

            {subjects.map(subject => (
                <div className="question-card" key={subject.id}>
                    <strong>{subject.name}</strong>
                    <button onClick={() => deleteSubject(subject.id)}>Delete</button>
                </div>
            ))}
        </main>
    );
}

function Questions() {
    const [questions, setQuestions] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [questionText, setQuestionText] = useState("");
    const [subjectId, setSubjectId] = useState("");
    const [difficulty, setDifficulty] = useState("easy");
    const [type, setType] = useState("mcq");
    const [options, setOptions] = useState(["", "", "", ""]);
    const [correct, setCorrect] = useState(0);
    const [search, setSearch] = useState("");

    async function loadData() {
        try {
            const [qData, sData] = await Promise.all([
                apiRequest("/questions"),
                apiRequest("/subjects")
            ]);

            setQuestions(qData.questions || qData);
            setSubjects(Array.isArray(sData) ? sData : sData.subjects || []);
        } catch (error) {
            alert(error.message);
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    async function addQuestion(e) {
        e.preventDefault();

        if (!subjectId || !questionText.trim()) {
            alert("Please fill all question fields.");
            return;
        }

        const requiredOptions = type === "mcq"
            ? options
            : options.slice(0, 2);

        if (requiredOptions.some(option => !option.trim())) {
            alert("Please fill all answer options.");
            return;
        }

        try {
            await apiRequest("/questions", {
                method: "POST",
                body: JSON.stringify({
                    text: questionText.trim(),
                    subject_id: subjectId,
                    difficulty,
                    type,
                    options: requiredOptions.map((option, index) => ({
                        text: option.trim(),
                        is_correct: index === correct ? 1 : 0
                    }))
                })
            });

            alert("Question added successfully!");

            setQuestionText("");
            setOptions(["", "", "", ""]);
            setCorrect(0);

            loadData();
        } catch (error) {
            alert(error.message);
        }
    }

    async function deleteQuestion(id) {
        if (!window.confirm("Delete this question?")) return;

        try {
            await apiRequest(`/questions/${id}`, { method: "DELETE" });
            loadData();
        } catch (error) {
            alert(error.message);
        }
    }

    const filtered = questions.filter(q =>
        (q.text || "").toLowerCase().includes(search.toLowerCase())
    );

    return (
        <main className="page">
            <h1>Question Bank</h1>

            <form onSubmit={addQuestion} className="form-box">
                <h2>Add New Question</h2>

                <textarea
                    placeholder="Enter your question"
                    value={questionText}
                    onChange={e => setQuestionText(e.target.value)}
                    required
                />

                <select
                    value={subjectId}
                    onChange={e => setSubjectId(e.target.value)}
                    required
                >
                    <option value="">Select Subject</option>
                    {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                            {s.name}
                        </option>
                    ))}
                </select>

                <select
                    value={difficulty}
                    onChange={e => setDifficulty(e.target.value)}
                >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                </select>

                <select
                    value={type}
                    onChange={e => {
                        setType(e.target.value);
                        setCorrect(0);
                    }}
                >
                    <option value="mcq">MCQ</option>
                    <option value="true_false">True / False</option>
                </select>

                {(type === "mcq" ? options : options.slice(0, 2)).map((option, index) => (
                    <div key={index}>
                        <input
                            placeholder={`Option ${index + 1}`}
                            value={option}
                            onChange={e => {
                                const updated = [...options];
                                updated[index] = e.target.value;
                                setOptions(updated);
                            }}
                            required
                        />

                        <label>
                            <input
                                type="radio"
                                name="correct"
                                checked={correct === index}
                                onChange={() => setCorrect(index)}
                            />
                            Correct answer
                        </label>
                    </div>
                ))}

                <button type="submit">Add Question</button>
            </form>

            <h2>Existing Questions</h2>

            <input
                placeholder="Search questions..."
                value={search}
                onChange={e => setSearch(e.target.value)}
            />

            {filtered.map(q => (
                <div className="question-card" key={q.id}>
                    <p>{q.text}</p>
                    <small>{q.subject_name} | {q.difficulty}</small>
                    <button onClick={() => deleteQuestion(q.id)}>Delete</button>
                </div>
            ))}
        </main>
    );
}

function Quizzes() {
    const [quizzes, setQuizzes] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [title, setTitle] = useState("");
    const [assessmentType, setAssessmentType] = useState("quiz");
    const [subjectId, setSubjectId] = useState("");
    const [timeLimit, setTimeLimit] = useState(10);
    const [selectedQuestions, setSelectedQuestions] = useState([]);

    async function loadData() {
        try {
            const [quizData, questionData, subjectData] = await Promise.all([
                apiRequest("/quizzes"),
                apiRequest("/questions"),
                apiRequest("/subjects")
            ]);

            setQuizzes(Array.isArray(quizData) ? quizData : quizData.quizzes || []);
            setQuestions(questionData.questions || questionData);
            setSubjects(Array.isArray(subjectData) ? subjectData : subjectData.subjects || []);
        } catch (error) {
            alert(error.message);
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    async function createQuiz(e) {
        e.preventDefault();

        try {
            await apiRequest("/quizzes", {
                method: "POST",
                body: JSON.stringify({
                    title,
                    type: assessmentType,
                    subject_id: subjectId,
                    time_limit_minutes: Number(timeLimit),
                    start_time: new Date().toISOString().slice(0, 19).replace("T", " "),
                    end_time: "2027-12-31 23:59:00",
                    question_ids: selectedQuestions
                })
            });

            alert(`${assessmentType === "quiz" ? "Quiz" : "Exam"} created successfully!`);

            setTitle("");
            setAssessmentType("quiz");
            setSubjectId("");
            setTimeLimit(10);
            setSelectedQuestions([]);

            loadData();
        } catch (error) {
            alert(error.message);
        }
    }

    async function deleteQuiz(id) {
        if (!window.confirm("Delete this quiz or exam?")) return;

        try {
            await apiRequest(`/quizzes/${id}`, { method: "DELETE" });
            loadData();
        } catch (error) {
            alert(error.message);
        }
    }

    return (
        <main className="page">
            <h1>Manage Quizzes & Exams</h1>

            <form onSubmit={createQuiz} className="form-box">
                <h2>Create New Quiz / Exam</h2>

                <label>Assessment Type</label>
                <select
                    value={assessmentType}
                    onChange={e => setAssessmentType(e.target.value)}
                    required
                >
                    <option value="quiz">Quiz</option>
                    <option value="exam">Exam</option>
                </select>

                <label>Title</label>
                <input
                    placeholder="Enter Quiz / Exam Title"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                />

                <label>Subject</label>
                <select
                    value={subjectId}
                    onChange={e => setSubjectId(e.target.value)}
                    required
                >
                    <option value="">Select Subject</option>
                    {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                            {s.name}
                        </option>
                    ))}
                </select>

                <label>Time Limit (minutes)</label>
                <input
                    type="number"
                    min="1"
                    value={timeLimit}
                    onChange={e => setTimeLimit(e.target.value)}
                    required
                />

                <h3>Select Questions</h3>

                {questions.map(q => (
                    <label key={q.id}>
                        <input
                            type="checkbox"
                            checked={selectedQuestions.includes(q.id)}
                            onChange={e => setSelectedQuestions(old =>
                                e.target.checked
                                    ? [...old, q.id]
                                    : old.filter(id => id !== q.id)
                            )}
                        />
                        {q.text}
                    </label>
                ))}

                <button type="submit" disabled={selectedQuestions.length === 0}>
                    Create {assessmentType === "quiz" ? "Quiz" : "Exam"}
                </button>
            </form>

            <h2>Existing Quizzes & Exams</h2>

            {quizzes.map(q => (
                <div className="question-card" key={q.id}>
                    <strong>{q.title}</strong>
                    <p>Type: {q.type || "Quiz"}</p>
                    <p>{q.subject_name}</p>
                    <button onClick={() => deleteQuiz(q.id)}>Delete</button>
                </div>
            ))}
        </main>
    );
}

function AppContent() {
    const [loggedIn, setLoggedIn] = useState(!!getToken());

    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user")) || null;
        } catch {
            return null;
        }
    });

    const homePath = user?.role === "student"
        ? "/student-dashboard"
        : "/questions";

    return (
        <LoginContext.Provider value={{ loggedIn, setLoggedIn, user, setUser }}>
            <Navbar />

            <Routes>
                <Route path="/" element={
                    loggedIn
                        ? <Navigate to={homePath} replace />
                        : <Navigate to="/login" replace />
                } />

                <Route path="/login" element={
                    loggedIn ? <Navigate to={homePath} /> : <Login />
                } />

                <Route path="/register" element={
                    loggedIn ? <Navigate to={homePath} /> : <Register />
                } />

                <Route path="/questions" element={
                    <ProtectedRoute roles={["teacher", "admin"]}>
                        <Questions />
                    </ProtectedRoute>
                } />

                <Route path="/subjects" element={
                    <ProtectedRoute roles={["teacher", "admin"]}>
                        <Subjects />
                    </ProtectedRoute>
                } />

                <Route path="/quizzes" element={
                    <ProtectedRoute roles={["teacher", "admin"]}>
                        <Quizzes />
                    </ProtectedRoute>
                } />

                <Route path="/student-dashboard" element={
                    <ProtectedRoute roles={["student"]}>
                        <StudentDashboard />
                    </ProtectedRoute>
                } />

                <Route path="/attempt/:attemptId" element={
                    <ProtectedRoute roles={["student"]}>
                        <QuizAttempt />
                    </ProtectedRoute>
                } />

                <Route path="/my-results" element={
                    <ProtectedRoute roles={["student"]}>
                        <MyResults />
                    </ProtectedRoute>
                } />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </LoginContext.Provider>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AppContent />
        </BrowserRouter>
    );
}

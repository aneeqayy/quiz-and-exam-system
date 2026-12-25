
const pool = require("../config/db");

// Start quiz attempt
exports.startAttempt = async (req, res) => {
  try {
    const quizId = req.params.id;
    const studentId = req.user.id;

    const [quizzes] = await pool.query(
      "SELECT * FROM quizzes WHERE id = ?",
      [quizId]
    );

    if (!quizzes.length) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    const quiz = quizzes[0];
    const now = new Date();

    if (
      (quiz.start_time && now < new Date(quiz.start_time)) ||
      (quiz.end_time && now > new Date(quiz.end_time))
    ) {
      return res.status(400).json({ message: "Quiz is not available now" });
    }

    const [existing] = await pool.query(
      "SELECT * FROM attempts WHERE quiz_id = ? AND student_id = ?",
      [quizId, studentId]
    );

    if (existing.length) {
      if (existing[0].submit_time) {
        return res.status(409).json({
          message: "You have already submitted this quiz"
        });
      }

      return res.json({
        message: "Existing attempt found",
        attemptId: existing[0].id
      });
    }

    const [result] = await pool.query(
      "INSERT INTO attempts (quiz_id, student_id, start_time) VALUES (?, ?, NOW())",
      [quizId, studentId]
    );

    res.status(201).json({
      message: "Quiz started successfully",
      attemptId: result.insertId
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get attempt questions
exports.getAttempt = async (req, res) => {
  try {
    const attemptId = req.params.id;
    const studentId = req.user.id;

    const [attempts] = await pool.query(
      `SELECT a.*, q.title, q.time_limit_minutes
       FROM attempts a
       JOIN quizzes q ON a.quiz_id = q.id
       WHERE a.id = ? AND a.student_id = ?`,
      [attemptId, studentId]
    );

    if (!attempts.length) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    const attempt = attempts[0];

    if (attempt.submit_time) {
      return res.status(400).json({ message: "Quiz already submitted" });
    }

    const [questions] = await pool.query(
      `SELECT q.id, q.text, q.type, q.difficulty
       FROM quiz_questions qq
       JOIN questions q ON qq.question_id = q.id
       WHERE qq.quiz_id = ?`,
      [attempt.quiz_id]
    );

    for (const question of questions) {
      const [options] = await pool.query(
        "SELECT id, text FROM options WHERE question_id = ?",
        [question.id]
      );
      question.options = options;
    }

    const duration = Number(attempt.time_limit_minutes) * 60;
    const elapsed = Math.floor(
      (Date.now() - new Date(attempt.start_time).getTime()) / 1000
    );
    const remainingSeconds = Math.max(0, duration - elapsed);

    res.json({ attempt, questions, remainingSeconds });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// Submit attempt
exports.submitAttempt = async (req, res) => {
  let connection;

  try {
    connection = await pool.getConnection();

    const attemptId = req.params.id;
    const studentId = req.user.id;
    const answers = req.body.answers;

    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: "Answers must be an array" });
    }

    await connection.beginTransaction();

    const [attempts] = await connection.query(
      `SELECT * FROM attempts
       WHERE id = ? AND student_id = ?
       FOR UPDATE`,
      [attemptId, studentId]
    );

    if (!attempts.length) {
      await connection.rollback();
      return res.status(404).json({ message: "Attempt not found" });
    }

    if (attempts[0].submit_time) {
      await connection.rollback();
      return res.status(400).json({ message: "Quiz already submitted" });
    }

    const [quizQuestions] = await connection.query(
      "SELECT question_id FROM quiz_questions WHERE quiz_id = ?",
      [attempts[0].quiz_id]
    );

    const allowedQuestions = quizQuestions.map(q => Number(q.question_id));

    let score = 0;

    for (const answer of answers) {
      const questionId = Number(
        answer.questionId ?? answer.question_id
      );

      const rawOptionId = answer.optionId ?? answer.option_id;
      const optionId = rawOptionId ? Number(rawOptionId) : null;

      if (!allowedQuestions.includes(questionId)) {
        throw new Error("Invalid question submitted");
      }

      let isCorrect = 0;

      if (optionId !== null) {
        const [options] = await connection.query(
          `SELECT id FROM options
           WHERE id = ? AND question_id = ? AND is_correct = 1`,
          [optionId, questionId]
        );

        if (options.length) {
          isCorrect = 1;
          score++;
        }
      }

      await connection.query(
        `INSERT INTO attempt_answers
         (attempt_id, question_id, option_id, is_correct)
         VALUES (?, ?, ?, ?)`,
        [attemptId, questionId, optionId, isCorrect]
      );
    }

    await connection.query(
      "UPDATE attempts SET score = ?, submit_time = NOW() WHERE id = ?",
      [score, attemptId]
    );

    await connection.commit();

    res.json({
      message: "Quiz submitted successfully",
      score,
      totalQuestions: allowedQuestions.length
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error(error);
    res.status(500).json({ message: "Could not submit quiz" });
  } finally {
    if (connection) connection.release();
  }
};

// Student results
exports.myResults = async (req, res) => {
  try {
    const [results] = await pool.query(
      `SELECT a.id AS id, q.title AS quiz_title, a.score,
              a.start_time, a.submit_time,
              (SELECT COUNT(*) FROM quiz_questions qq
               WHERE qq.quiz_id = a.quiz_id) AS total_questions
       FROM attempts a
       JOIN quizzes q ON a.quiz_id = q.id
       WHERE a.student_id = ?
       ORDER BY a.id DESC`,
      [req.user.id]
    );

    res.json(results);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

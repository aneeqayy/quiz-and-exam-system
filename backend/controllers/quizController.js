
const pool = require("../config/db");

// GET ALL QUIZZES AND EXAMS
exports.getAll = async (req, res) => {
  try {
    const [quizzes] = await pool.query(`
      SELECT 
        q.*,
        s.name AS subject_name,
        u.name AS teacher_name,
        COUNT(qq.question_id) AS total_questions
      FROM quizzes q
      LEFT JOIN subjects s ON q.subject_id = s.id
      LEFT JOIN users u ON q.created_by = u.id
      LEFT JOIN quiz_questions qq ON q.id = qq.quiz_id
      GROUP BY q.id
      ORDER BY q.id DESC
    `);

    res.json(quizzes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not fetch quizzes" });
  }
};

// GET SINGLE QUIZ OR EXAM
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;

    const [quizzes] = await pool.query(
      "SELECT * FROM quizzes WHERE id = ?",
      [id]
    );

    if (quizzes.length === 0) {
      return res.status(404).json({ message: "Quiz or Exam not found" });
    }

    const [questions] = await pool.query(
      `SELECT q.id, q.text, q.difficulty, q.type
       FROM quiz_questions qq
       JOIN questions q ON qq.question_id = q.id
       WHERE qq.quiz_id = ?`,
      [id]
    );

    res.json({
      ...quizzes[0],
      questions
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not fetch quiz or exam" });
  }
};

// CREATE QUIZ OR EXAM
exports.create = async (req, res) => {
  let connection;

  try {
    const {
      title,
      type = "quiz",
      subject_id,
      time_limit_minutes,
      start_time,
      end_time,
      question_ids
    } = req.body;

    if (!["quiz", "exam"].includes(type)) {
      return res.status(400).json({
        message: "Type must be quiz or exam"
      });
    }

    if (
      !title ||
      !time_limit_minutes ||
      !start_time ||
      !end_time ||
      !Array.isArray(question_ids) ||
      question_ids.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide all details and select questions"
      });
    }

    if (
      !Number.isInteger(Number(time_limit_minutes)) ||
      Number(time_limit_minutes) <= 0
    ) {
      return res.status(400).json({
        message: "Time limit must be a positive number"
      });
    }

    if (new Date(end_time) <= new Date(start_time)) {
      return res.status(400).json({
        message: "End time must be after start time"
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO quizzes
       (title, type, subject_id, created_by, time_limit_minutes, start_time, end_time)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        type,
        subject_id || null,
        req.user.id,
        Number(time_limit_minutes),
        start_time,
        end_time
      ]
    );

    const quizId = result.insertId;

    for (const questionId of [...new Set(question_ids)]) {
      await connection.query(
        `INSERT INTO quiz_questions (quiz_id, question_id)
         VALUES (?, ?)`,
        [quizId, questionId]
      );
    }

    await connection.commit();

    res.status(201).json({
      message: `${type} created successfully`,
      quizId
    });

  } catch (error) {
    if (connection) await connection.rollback();

    console.error(error);
    res.status(500).json({
      message: "Could not create quiz or exam. Check selected questions and subject."
    });

  } finally {
    if (connection) connection.release();
  }
};

// UPDATE QUIZ OR EXAM
exports.update = async (req, res) => {
  let connection;

  try {
    const { id } = req.params;

    const {
      title,
      type = "quiz",
      subject_id,
      time_limit_minutes,
      start_time,
      end_time,
      question_ids
    } = req.body;

    if (!["quiz", "exam"].includes(type)) {
      return res.status(400).json({
        message: "Type must be quiz or exam"
      });
    }

    if (
      !title ||
      !time_limit_minutes ||
      !start_time ||
      !end_time ||
      !Array.isArray(question_ids) ||
      question_ids.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide all details and questions"
      });
    }

    if (
      !Number.isInteger(Number(time_limit_minutes)) ||
      Number(time_limit_minutes) <= 0 ||
      new Date(end_time) <= new Date(start_time)
    ) {
      return res.status(400).json({
        message: "Invalid time limit or dates"
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [result] = await connection.query(
      `UPDATE quizzes
       SET title = ?, type = ?, subject_id = ?, time_limit_minutes = ?,
           start_time = ?, end_time = ?
       WHERE id = ? AND created_by = ?`,
      [
        title,
        type,
        subject_id || null,
        Number(time_limit_minutes),
        start_time,
        end_time,
        id,
        req.user.id
      ]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Quiz or exam not found or you cannot edit it"
      });
    }

    await connection.query(
      "DELETE FROM quiz_questions WHERE quiz_id = ?",
      [id]
    );

    for (const questionId of [...new Set(question_ids)]) {
      await connection.query(
        `INSERT INTO quiz_questions (quiz_id, question_id)
         VALUES (?, ?)`,
        [id, questionId]
      );
    }

    await connection.commit();

    res.json({ message: "Quiz or Exam updated successfully" });

  } catch (error) {
    if (connection) await connection.rollback();

    console.error(error);
    res.status(500).json({ message: "Could not update quiz or exam" });

  } finally {
    if (connection) connection.release();
  }
};

// DELETE QUIZ OR EXAM
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      "DELETE FROM quizzes WHERE id = ? AND created_by = ?",
      [id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Quiz or exam not found or you cannot delete it"
      });
    }

    res.json({ message: "Quiz or Exam deleted successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete quiz or exam" });
  }
};

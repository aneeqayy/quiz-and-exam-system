
const pool = require("../config/db");

// GET ALL QUIZZES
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

// GET SINGLE QUIZ
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;

    const [quizzes] = await pool.query(
      "SELECT * FROM quizzes WHERE id = ?",
      [id]
    );

    if (quizzes.length === 0) {
      return res.status(404).json({ message: "Quiz not found" });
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
    res.status(500).json({ message: "Could not fetch quiz" });
  }
};

// CREATE QUIZ
exports.create = async (req, res) => {
  let connection;

  try {
    const {
      title,
      subject_id,
      time_limit_minutes,
      start_time,
      end_time,
      question_ids
    } = req.body;

    if (
      !title ||
      !time_limit_minutes ||
      !start_time ||
      !end_time ||
      !Array.isArray(question_ids) ||
      question_ids.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide all quiz details and select questions"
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
       (title, subject_id, created_by, time_limit_minutes, start_time, end_time)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        title,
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
      message: "Quiz created successfully",
      quizId
    });

  } catch (error) {
    if (connection) await connection.rollback();

    console.error(error);
    res.status(500).json({
      message: "Could not create quiz. Check selected questions and subject."
    });

  } finally {
    if (connection) connection.release();
  }
};

// UPDATE QUIZ
exports.update = async (req, res) => {
  let connection;

  try {
    const { id } = req.params;

    const {
      title,
      subject_id,
      time_limit_minutes,
      start_time,
      end_time,
      question_ids
    } = req.body;

    if (
      !title ||
      !time_limit_minutes ||
      !start_time ||
      !end_time ||
      !Array.isArray(question_ids) ||
      question_ids.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide all quiz details and questions"
      });
    }

    if (Number(time_limit_minutes) <= 0 ||
        new Date(end_time) <= new Date(start_time)) {
      return res.status(400).json({
        message: "Invalid time limit or quiz dates"
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [result] = await connection.query(
      `UPDATE quizzes
       SET title = ?, subject_id = ?, time_limit_minutes = ?,
           start_time = ?, end_time = ?
       WHERE id = ? AND created_by = ?`,
      [
        title,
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
        message: "Quiz not found or you cannot edit it"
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

    res.json({ message: "Quiz updated successfully" });

  } catch (error) {
    if (connection) await connection.rollback();

    console.error(error);
    res.status(500).json({ message: "Could not update quiz" });

  } finally {
    if (connection) connection.release();
  }
};

// DELETE QUIZ
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      "DELETE FROM quizzes WHERE id = ? AND created_by = ?",
      [id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Quiz not found or you cannot delete it"
      });
    }

    res.json({ message: "Quiz deleted successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not delete quiz" });
  }
};

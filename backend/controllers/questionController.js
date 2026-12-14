
const pool = require("../config/db");

// GET ALL QUESTIONS WITH SEARCH AND FILTERS
exports.getAll = async (req, res) => {
    try {
        const {
            subject,
            difficulty,
            search,
            page = 1,
            limit = 10
        } = req.query;

        const currentPage = Math.max(1, parseInt(page) || 1);
        const pageLimit = Math.min(50, Math.max(1, parseInt(limit) || 10));
        const offset = (currentPage - 1) * pageLimit;

        let sql = `
      SELECT q.*, s.name AS subject_name
      FROM questions q
      LEFT JOIN subjects s ON q.subject_id = s.id
      WHERE 1=1
    `;

        let countSql = `
      SELECT COUNT(*) AS total
      FROM questions q
      WHERE 1=1
    `;

        const params = [];
        const countParams = [];

        if (subject) {
            sql += " AND q.subject_id = ?";
            countSql += " AND q.subject_id = ?";
            params.push(subject);
            countParams.push(subject);
        }

        if (difficulty) {
            sql += " AND q.difficulty = ?";
            countSql += " AND q.difficulty = ?";
            params.push(difficulty);
            countParams.push(difficulty);
        }

        if (search) {
            sql += " AND q.text LIKE ?";
            countSql += " AND q.text LIKE ?";
            params.push(`%${search}%`);
            countParams.push(`%${search}%`);
        }

        sql += " ORDER BY q.id DESC LIMIT ? OFFSET ?";
        params.push(pageLimit, offset);

        const [questions] = await pool.query(sql, params);
        const [count] = await pool.query(countSql, countParams);

        res.json({
            questions,
            total: count[0].total,
            page: currentPage,
            limit: pageLimit
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not fetch questions" });
    }
};


// ADD NEW QUESTION
exports.create = async (req, res) => {
    let connection;

    try {
        const {
            subject_id,
            text,
            type,
            difficulty,
            options
        } = req.body;

        if (!subject_id || !text || !type || !difficulty) {
            return res.status(400).json({
                message: "All question fields are required"
            });
        }

        if (!["mcq", "true_false"].includes(type)) {
            return res.status(400).json({ message: "Invalid question type" });
        }

        if (!["easy", "medium", "hard"].includes(difficulty)) {
            return res.status(400).json({ message: "Invalid difficulty" });
        }

        if (!Array.isArray(options) || options.length < 2) {
            return res.status(400).json({
                message: "At least two options are required"
            });
        }

        if (options.filter(o => o.is_correct).length !== 1) {
            return res.status(400).json({
                message: "Select exactly one correct option"
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [result] = await connection.query(
            `INSERT INTO questions
       (subject_id, text, type, difficulty, created_by)
       VALUES (?, ?, ?, ?, ?)`,
            [subject_id, text, type, difficulty, req.user.id]
        );

        for (const option of options) {
            await connection.query(
                `INSERT INTO options (question_id, text, is_correct)
         VALUES (?, ?, ?)`,
                [result.insertId, option.text, option.is_correct ? 1 : 0]
            );
        }

        await connection.commit();

        res.status(201).json({
            message: "Question added successfully",
            questionId: result.insertId
        });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error);
        res.status(500).json({ message: "Could not add question" });

    } finally {
        if (connection) connection.release();
    }
};


// UPDATE QUESTION
exports.update = async (req, res) => {
    let connection;

    try {
        const { id } = req.params;
        const { subject_id, text, type, difficulty, options } = req.body;

        if (!subject_id || !text || !type || !difficulty) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (!["mcq", "true_false"].includes(type) ||
            !["easy", "medium", "hard"].includes(difficulty)) {
            return res.status(400).json({ message: "Invalid question details" });
        }

        if (!Array.isArray(options) || options.length < 2 ||
            options.filter(o => o.is_correct).length !== 1) {
            return res.status(400).json({
                message: "Provide options and exactly one correct answer"
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [result] = await connection.query(
            `UPDATE questions
       SET subject_id=?, text=?, type=?, difficulty=?
       WHERE id=?`,
            [subject_id, text, type, difficulty, id]
        );

        if (result.affectedRows === 0) {
            await connection.rollback();
            return res.status(404).json({ message: "Question not found" });
        }

        await connection.query(
            "DELETE FROM options WHERE question_id = ?",
            [id]
        );

        for (const option of options) {
            await connection.query(
                `INSERT INTO options (question_id, text, is_correct)
         VALUES (?, ?, ?)`,
                [id, option.text, option.is_correct ? 1 : 0]
            );
        }

        await connection.commit();

        res.json({ message: "Question updated successfully" });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error);
        res.status(500).json({ message: "Could not update question" });

    } finally {
        if (connection) connection.release();
    }
};


// DELETE QUESTION
exports.remove = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            "DELETE FROM questions WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Question not found" });
        }

        res.json({ message: "Question deleted successfully" });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Could not delete question. It may be used in a quiz."
        });
    }
};


const pool = require("../config/db");

// GET ALL SUBJECTS
exports.getAll = async (req, res) => {
    try {
        const [subjects] = await pool.query(
            "SELECT id, name, created_by FROM subjects ORDER BY id DESC"
        );

        res.json(subjects);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not fetch subjects" });
    }
};

// ADD SUBJECT
exports.create = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: "Subject name is required" });
        }

        const [result] = await pool.query(
            "INSERT INTO subjects (name, created_by) VALUES (?, ?)",
            [name.trim(), req.user.id]
        );

        res.status(201).json({
            message: "Subject added successfully",
            id: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not add subject" });
    }
};

// UPDATE SUBJECT
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: "Subject name is required" });
        }

        const [result] = await pool.query(
            "UPDATE subjects SET name = ? WHERE id = ?",
            [name.trim(), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Subject not found" });
        }

        res.json({ message: "Subject updated successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Could not update subject" });
    }
};

// DELETE SUBJECT
exports.remove = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await pool.query(
            "DELETE FROM subjects WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Subject not found" });
        }

        res.json({ message: "Subject deleted successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Subject cannot be deleted because it may contain questions."
        });
    }
};

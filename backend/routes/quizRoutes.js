
const express = require("express");
const router = express.Router();

const {
    authenticate,
    requireRole
} = require("../middleware/auth");

const {
    getAll,
    getOne,
    create,
    update,
    remove
} = require("../controllers/quizController");

router.get("/", authenticate, getAll);

router.get("/:id", authenticate, getOne);

router.post(
    "/",
    authenticate,
    requireRole("teacher", "admin"),
    create
);

router.put(
    "/:id",
    authenticate,
    requireRole("teacher", "admin"),
    update
);

router.delete(
    "/:id",
    authenticate,
    requireRole("teacher", "admin"),
    remove
);

module.exports = router;

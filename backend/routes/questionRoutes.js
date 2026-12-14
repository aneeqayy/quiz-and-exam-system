
const express = require("express");
const router = express.Router();

const {
    authenticate,
    requireRole
} = require("../middleware/auth");

const {
    getAll,
    create,
    update,
    remove
} = require("../controllers/questionController");

router.get("/", authenticate, getAll);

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

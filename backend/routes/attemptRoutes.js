
const express = require("express");
const router = express.Router();

const {
    startAttempt,
    getAttempt,
    submitAttempt,
    myResults
} = require("../controllers/attemptController");

const { authenticate } = require("../middleware/auth");

router.post("/:id/start", authenticate, startAttempt);
router.get("/my-results", authenticate, myResults);
router.get("/:id", authenticate, getAttempt);
router.post("/:id/submit", authenticate, submitAttempt);

module.exports = router;

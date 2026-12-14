const express = require("express");
const router = express.Router();

const { authenticate, requireRole } = require("../middleware/auth");

const {
    startAttempt,
    getAttempt,
    submitAttempt,
    myResults
} = require("../controllers/attemptController");

router.post(
    "/:id/start",
    authenticate,
    requireRole("student"),
    startAttempt
);

router.get(
    "/:attemptId",
    authenticate,
    requireRole("student"),
    getAttempt
);

router.post(
    "/:attemptId/submit",
    authenticate,
    requireRole("student"),
    submitAttempt
);

router.get(
    "/my-results",
    authenticate,
    requireRole("student"),
    myResults
);

module.exports = router;
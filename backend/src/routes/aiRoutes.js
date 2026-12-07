const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { generateTaskSummary } = require("../controllers/aiController");

router.post("/tasks/:id/summary", protect, generateTaskSummary);

module.exports = router;

const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { getTaskMessages } = require("../controllers/messageController");

// Get chat history for a task
router.get("/:taskId", protect, getTaskMessages);

module.exports = router;
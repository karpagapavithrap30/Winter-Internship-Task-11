const express = require("express");
const router = express.Router();

const {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
    uploadTaskAttachment
} = require("../controllers/taskController");

const {
    upload,
    uploadToCloudinary
} = require("../middleware/uploadMiddleware");

const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { taskSchema } = require("../utils/validationSchemas");

// Create a task
router.post("/", protect, validate(taskSchema), createTask);

// Get all permitted tasks
router.get("/", protect, getTasks);

// Get task by ID
router.get("/:id", protect, getTaskById);

// Update task
router.put("/:id", protect, updateTask);

// Delete task
router.delete("/:id", protect, deleteTask);

// Upload task attachment
router.post(
    "/:id/attachment",
    protect,
    upload.single("file"),
    uploadToCloudinary,
    uploadTaskAttachment
);

module.exports = router;
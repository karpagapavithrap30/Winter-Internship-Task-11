const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getProfile,
    getAllUsers,
    getUserById,
    updateUser
} = require("../controllers/userController");

// Get logged-in user's profile
router.get("/profile", protect, getProfile);

// Admin only: Get all users
router.get("/", protect, authorizeRoles("Admin"), getAllUsers);

router.get("/:id", protect, authorizeRoles("Admin"), getUserById);

router.patch("/:id", protect, authorizeRoles("Admin"), updateUser);

module.exports = router;
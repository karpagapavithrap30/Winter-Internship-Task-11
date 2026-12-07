
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    logoutUser
} = require("../controllers/authController");

const validate = require("../middleware/validateMiddleware");

const authLimiter = require("../middleware/rateLimitMiddleware");

const {
    registerSchema,
    loginSchema
} = require("../utils/validationSchemas");


// Registration API
router.post("/register", validate(registerSchema), registerUser);

// Login API
router.post("/login", validate(loginSchema), loginUser);

// Logout API
router.post("/logout", authLimiter, validate(loginSchema),  logoutUser);

module.exports = router;

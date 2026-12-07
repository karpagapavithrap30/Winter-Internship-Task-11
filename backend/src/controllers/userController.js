const User = require("../models/User");

// GET ALL USERS (ADMIN ONLY)
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");

        res.status(200).json({
            message: "Users fetched successfully",
            users
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// GET MY PROFILE
const getProfile = (req, res) => {
    res.status(200).json({
        message: "Profile fetched successfully",
        user: req.user
    });
};

const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.status(200).json({ user });
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch user" });
    }
};

const updateUser = async (req, res) => {
    try {
        const { role, isActive } = req.body;
        const updates = {};
        if (role !== undefined) {
            if (!["Admin", "Member"].includes(role)) {
                return res.status(400).json({ message: "Invalid role" });
            }
            updates.role = role;
        }
        if (isActive !== undefined) {
            if (typeof isActive !== "boolean") {
                return res.status(400).json({ message: "isActive must be a boolean" });
            }
            updates.isActive = isActive;
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.status(200).json({ message: "User updated successfully", user });
    } catch (error) {
        res.status(500).json({ message: "Unable to update user" });
    }
};

module.exports = {
    getProfile,
    getAllUsers,
    getUserById,
    updateUser
};
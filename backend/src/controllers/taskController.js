const Task = require("../models/Task");

// CREATE TASK
const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            priority,
            dueDate,
            assignedTo
        } = req.body;

        const task = await Task.create({
            title,
            description,
            priority,
            dueDate,
            assignedTo,
            createdBy: req.user._id
        });

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// GET ALL TASKS
const getTasks = async (req, res) => {
    try {
        let tasks;
        const filter = {};
        if (req.query.status) {
            filter.status = req.query.status;
        }
        if (req.query.search) {
            filter.title = { $regex: req.query.search, $options: "i" };
        }

        if (req.user.role === "Admin") {
            tasks = await Task.find(filter)
                .populate("assignedTo", "name email")
                .populate("createdBy", "name email");
        } else {
            tasks = await Task.find({
                $or: [
                    { assignedTo: req.user._id },
                    { createdBy: req.user._id }
                ],
                ...filter
            })
                .populate("assignedTo", "name email")
                .populate("createdBy", "name email");
        }

        res.status(200).json({
            tasks
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// GET TASK BY ID
const getTaskById = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        if (
            req.user.role !== "Admin" &&
            task.assignedTo?.toString() !== req.user._id.toString() &&
            task.createdBy.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        res.status(200).json({
            task
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// UPDATE TASK
const updateTask = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        // Only Admin, assigned Member, or creator can update
        if (
            req.user.role !== "Admin" &&
            task.assignedTo?.toString() !== req.user._id.toString() &&
            task.createdBy.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "priority",
            "status",
            "dueDate",
            "assignedTo"
        ];

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                task[field] = req.body[field];
            }
        });

        await task.save();

        res.status(200).json({
            message: "Task updated successfully",
            task
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// DELETE TASK
const deleteTask = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        // Only Admin can delete tasks
        if (req.user.role !== "Admin") {
            return res.status(403).json({
                message: "Only Admin can delete tasks"
            });
        }

        await task.deleteOne();

        res.status(200).json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// UPLOAD TASK ATTACHMENT
const uploadTaskAttachment = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        if (
            req.user.role !== "Admin" &&
            task.assignedTo?.toString() !== req.user._id.toString() &&
            task.createdBy.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        if (!req.file || !req.file.cloudinaryUrl) {
            return res.status(400).json({
                message: "Please upload a file"
            });
        }

        task.attachment = req.file.cloudinaryUrl;
        await task.save();

        res.status(200).json({
            message: "File uploaded successfully",
            attachment: task.attachment
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
    uploadTaskAttachment
};

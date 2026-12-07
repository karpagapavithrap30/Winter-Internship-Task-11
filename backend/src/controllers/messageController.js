const Message = require("../models/Message");
const Task = require("../models/Task");

const getTaskMessages = async (req, res) => {
    try {
        const { taskId } = req.params;

        // Check whether the task exists
        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        // Check user permission
        const isAuthorized =
            req.user.role === "Admin" ||
            task.assignedTo?.toString() === req.user._id.toString() ||
            task.createdBy.toString() === req.user._id.toString();

        if (!isAuthorized) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        // Get the latest 100 messages
        const messages = await Message.find({ taskId })
            .populate("sender", "name email")
            .sort({ createdAt: 1 })
            .limit(100);

        res.status(200).json({
            message: "Chat history fetched successfully",
            messages
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch chat history"
        });
    }
};

module.exports = { getTaskMessages };
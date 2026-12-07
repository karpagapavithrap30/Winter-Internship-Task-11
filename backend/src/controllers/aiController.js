const { GoogleGenAI } = require("@google/genai");
const Task = require("../models/Task");

// GENERATE TASK SUMMARY
const generateTaskSummary = async (req, res) => {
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

        if (!process.env.GEMINI_API_KEY) {
            return res.status(503).json({
                message: "AI summaries are not configured"
            });
        }

        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const completion = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Summarize this task in a few clear sentences:

Title: ${task.title}
Description: ${task.description}
Priority: ${task.priority}
Status: ${task.status}`
        });

        const summary = completion.text;

        res.status(200).json({
            message: "AI summary generated successfully",
            summary
        });

    } catch (error) {
        console.error("Gemini AI Error:", error.message);

        res.status(500).json({
            message: "Unable to generate AI summary"
        });
    }
};

module.exports = { generateTaskSummary };
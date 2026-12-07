const { z } = require("zod");

const registerSchema = z.object({
    name: z.string().min(3, "Name must contain at least 3 characters"),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "Password must contain at least 8 characters")
});

const loginSchema = z.object({
    email: z.string().email("Enter a valid email"),
    password: z.string().min(1, "Password is required")
});

const taskSchema = z.object({
    title: z.string().min(3, "Title must contain at least 3 characters"),
    description: z.string().min(1, "Description is required"),
    priority: z.enum(["Low", "Medium", "High"]).optional(),
    dueDate: z.string().min(1, "Due date is required"),
    assignedTo: z.string().optional()
});

module.exports = {
    registerSchema,
    loginSchema,
    taskSchema
};
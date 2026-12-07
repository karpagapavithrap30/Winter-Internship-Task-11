
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Task = require("../models/Task");
const Message = require("../models/Message");

const initializeSocket = (server) => {

    const io = new Server(server, {
        cors: {
            origin: "http://localhost:5173",
            credentials: true
        }
    });

    // ==============================
    // SOCKET JWT AUTHENTICATION
    // ==============================

    io.use(async (socket, next) => {
        try {
            const cookieHeader =
                socket.handshake.headers.cookie || "";

            const tokenCookie = cookieHeader
                .split(";")
                .find((item) =>
                    item.trim().startsWith("token=")
                );

            if (!tokenCookie) {
                return next(
                    new Error("Authentication required")
                );
            }

            const token = decodeURIComponent(
                tokenCookie.trim().substring(6)
            );

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            const user = await User.findById(decoded.id)
                .select("-password");

            if (!user || !user.isActive) {
                return next(
                    new Error("Invalid user")
                );
            }

            socket.user = user;

            next();

        } catch (error) {
            next(
                new Error("Invalid or expired token")
            );
        }
    });

    // ==============================
    // SOCKET CONNECTION
    // ==============================

    io.on("connection", (socket) => {

        console.log(
            "Authenticated user connected:",
            socket.user.email
        );

        // ==============================
        // JOIN TASK CHAT ROOM
        // ==============================

        socket.on("joinTask", async (taskId) => {
            try {
                if (
                    typeof taskId !== "string" ||
                    !/^[a-f\d]{24}$/i.test(taskId)
                ) {
                    socket.emit("chatError", {
                        message: "Invalid task ID"
                    });
                    return;
                }

                const task = await Task.findById(taskId);

                if (!task) {
                    socket.emit("chatError", {
                        message: "Task not found"
                    });
                    return;
                }

                const isAuthorized =
                    socket.user.role === "Admin" ||
                    task.assignedTo?.toString() ===
                        socket.user._id.toString() ||
                    task.createdBy.toString() ===
                        socket.user._id.toString();

                if (!isAuthorized) {
                    socket.emit("chatError", {
                        message: "Access denied"
                    });
                    return;
                }

                socket.join(taskId);

                socket.emit("joinedTask", {
                    message: "Successfully joined task chat",
                    taskId
                });

            } catch (error) {
                socket.emit("chatError", {
                    message: "Unable to join task chat"
                });
            }
        });

        // ==============================
        // SEND TASK MESSAGE
        // ==============================

        socket.on("sendMessage", async (data) => {
            try {
                if (
                    !data ||
                    typeof data.taskId !== "string" ||
                    typeof data.message !== "string" ||
                    !data.message.trim() ||
                    data.message.length > 2000
                ) {
                    socket.emit("chatError", {
                        message: "Invalid message"
                    });
                    return;
                }

                const taskId = data.taskId;

                // Check whether user joined this room
                if (!socket.rooms.has(taskId)) {
                    socket.emit("chatError", {
                        message: "Join the task room first"
                    });
                    return;
                }

                // Check task existence
                const task = await Task.findById(taskId);

                if (!task) {
                    socket.emit("chatError", {
                        message: "Task not found"
                    });
                    return;
                }

                // Check user permission
                const isAuthorized =
                    socket.user.role === "Admin" ||
                    task.assignedTo?.toString() ===
                        socket.user._id.toString() ||
                    task.createdBy.toString() ===
                        socket.user._id.toString();

                if (!isAuthorized) {
                    socket.emit("chatError", {
                        message: "Access denied"
                    });
                    return;
                }

                // Save message in MongoDB
                const savedMessage = await Message.create({
                    taskId: taskId,
                    sender: socket.user._id,
                    message: data.message.trim()
                });

                // Broadcast saved message
                io.to(taskId).emit("receiveMessage", {
                    _id: savedMessage._id,
                    sender: socket.user.name,
                    senderId: socket.user._id,
                    message: savedMessage.message,
                    taskId: taskId,
                    time: savedMessage.createdAt
                });

            } catch (error) {
                console.error("Message Error:", error.message);

                socket.emit("chatError", {
                    message: "Unable to send message"
                });
            }
        });

        // ==============================
        // ADMIN ANNOUNCEMENT
        // ==============================

        socket.on("sendAnnouncement", (data) => {

            if (socket.user.role !== "Admin") {
                socket.emit("chatError", {
                    message: "Only Admin can send announcements"
                });
                return;
            }

            if (
                !data ||
                typeof data.message !== "string" ||
                !data.message.trim() ||
                data.message.length > 2000
            ) {
                socket.emit("chatError", {
                    message: "Invalid announcement"
                });
                return;
            }

            io.emit("receiveAnnouncement", {
                sender: socket.user.name,
                message: data.message.trim(),
                time: new Date()
            });
        });

        // ==============================
        // USER DISCONNECTION
        // ==============================

        socket.on("disconnect", () => {

            console.log(
                "User disconnected:",
                socket.user.email
            );

        });

    });

    return io;
};

module.exports = initializeSocket;

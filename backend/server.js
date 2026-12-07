
require("dotenv").config();

const http = require("http");
const app = require("./app");

const logger = require("./src/utils/logger");
const connectDB = require("./src/config/db");
const initializeSocket = require("./src/sockets/socket");

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

initializeSocket(server);

const startServer = async () => {
    await connectDB();

    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        logger.info(`PulseWorks AI server running on port ${PORT}`);
    });
};

startServer();

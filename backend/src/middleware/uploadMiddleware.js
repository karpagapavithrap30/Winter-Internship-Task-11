const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");

const storage = multer.memoryStorage();

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (_req, file, next) => {
        const allowedTypes = [
            "image/jpeg", "image/png", "image/gif", "image/webp",
            "application/pdf",
            "text/plain",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        ];
        if (!allowedTypes.includes(file.mimetype)) {
            return next(new Error("Unsupported file type"));
        }
        next(null, true);
    }
});

const uploadToCloudinary = (req, res, next) => {
    if (!req.file) {
        return next();
    }

    const stream = cloudinary.uploader.upload_stream(
        {
            folder: "pulseworks_tasks",
            resource_type: "auto"
        },
        (error, result) => {
            if (error) {
                return res.status(500).json({
                    message: "File upload failed"
                });
            }

            req.file.cloudinaryUrl = result.secure_url;
            next();
        }
    );

    streamifier.createReadStream(req.file.buffer).pipe(stream);
};

module.exports = {
    upload,
    uploadToCloudinary
};
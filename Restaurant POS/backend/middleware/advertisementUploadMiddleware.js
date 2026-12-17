import multer from "multer";

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "video/mp4",
    "video/webm",
    "video/quicktime"
];

const upload = multer({
    storage: multer.memoryStorage(),

    fileFilter: (req, file, cb) => {
        if (allowedMimeTypes.includes(file.mimetype)) {
            return cb(null, true);
        }

        const error = new Error(
            "Only JPG, PNG, WEBP, GIF, MP4, WEBM and MOV files are allowed."
        );

        error.statusCode = 400;

        return cb(error);
    },

    limits: {
        fileSize: 50 * 1024 * 1024,
        files: 1,
        fields: 10,
        parts: 11
    }
});

export default upload;
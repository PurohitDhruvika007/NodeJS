
const notFound = (req, res, next) => {
    const error = new Error(`Not Found - ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
};

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode =
        err.statusCode ||
        (res.statusCode !== 200 ? res.statusCode : 500);

    let message = err.message || "Internal Server Error";

    if (err.name === "MulterError") {
        statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

        message =
            err.code === "LIMIT_FILE_SIZE"
                ? "Image size must not exceed 5 MB."
                : "Invalid file upload.";
    }

    res.status(statusCode).json({
        success: false,
        message
    });
};

export { notFound, errorHandler };

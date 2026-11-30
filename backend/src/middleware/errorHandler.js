export default function errorHandler(err, req, res, next) {
    console.error(err.message);

    if (res.headersSent) {
        return next(err);
    }

    const statusCode = err.statusCode || 500;

    return res.status(statusCode).json({
        success: false,
        error: statusCode === 500
            ? "Internal Server Error"
            : err.message
    });
}
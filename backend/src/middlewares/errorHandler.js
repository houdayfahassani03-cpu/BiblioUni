const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message;

    if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors)
            .map(error => error.message)
            .join(", ");
    }

    if (err.name === "CastError") {
        statusCode = 400;
        message = "Identifiant invalide";
    }

    if (err.code === 11000) {
        statusCode = 409;
        message = "Cette donnee existe deja";
    }

    if (statusCode === 500) {
        console.error(err);
        message = "Erreur interne du serveur";
    }

    res.status(statusCode).json({
        success: false,
        message
    });
};

export default errorHandler;

import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import mongoose from "mongoose";
import recommandationRoutes from "./routes/recommandationRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

// Configuration
import connectMongoDB from "./config/mongodb.js";
import { closeNeo4j } from "./config/neo4j.js";

// Modeles
import Sync from "./models/Sync.js";

// Routes
import lecteurRoutes from "./routes/lecteurRoutes.js";
import themeRoutes from "./routes/themeRoutes.js";
import livreRoutes from "./routes/livreRoutes.js";
import empruntRoutes from "./routes/empruntRoutes.js";
import appreciationRoutes from "./routes/appreciationRoutes.js";
import syncRoutes from "./routes/syncRoutes.js";
// Middlewares et utilitaires
import errorHandler from "./middlewares/errorHandler.js";
import AppError from "./utils/AppError.js";

// Worker de synchronisation
import {
    startSyncWorker,
    stopSyncWorker
} from "./workers/syncWorker.js";

const app = express();

const PORT = process.env.PORT || 5001;

let server = null;
let isShuttingDown = false;

// ==========================================
// 1. MIDDLEWARES
// ==========================================

app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());

// ==========================================
// 2. ROUTE PRINCIPALE
// ==========================================

app.get("/", (req, res) => {
    res.json({
        message: "API Bibliotheque Universitaire",
        status: "success"
    });
});

// ==========================================
// 3. VERIFICATION DU SERVEUR
// ==========================================

app.get("/api/health", (req, res) => {
    const isConnected =
        mongoose.connection.readyState === 1;

    res.status(isConnected ? 200 : 503).json({
        status: isConnected ? "OK" : "ERROR",
        service: "Bibliotheque Universitaire",
        mongodb: isConnected
            ? "Connected"
            : "Disconnected"
    });
});

// ==========================================
// 4. ROUTES API
// ==========================================

app.use("/api/lecteurs", lecteurRoutes);
app.use("/api/themes", themeRoutes);
app.use("/api/livres", livreRoutes);
app.use("/api/emprunts", empruntRoutes);
app.use("/api/appreciations", appreciationRoutes);
app.use("/api/sync", syncRoutes);
app.use("/api/recommandations", recommandationRoutes);
app.use("/api/dashboard", dashboardRoutes);

// ==========================================
// 5. ROUTE INTROUVABLE
// ==========================================

app.use((req, res, next) => {
    next(new AppError("Route introuvable", 404));
});

// ==========================================
// 6. GESTION DES ERREURS
// ==========================================

app.use(errorHandler);

// ==========================================
// 7. ARRET PROPRE DU SERVEUR
// ==========================================

const shutdown = async (signal, exitCode = 0) => {
    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    console.log(`\nSignal recu : ${signal}`);
    console.log("Arret du serveur en cours...");

    const forceExit = setTimeout(() => {
        console.error("Delai d'arret depasse");
        process.exit(1);
    }, 60000);

    try {
        // Arreter les nouvelles requetes HTTP
        if (server && server.listening) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }
                });
            });

            console.log("Serveur HTTP arrete");
        }

        // Attendre la fin du cycle de synchronisation
        await stopSyncWorker();

        console.log("Worker de synchronisation arrete");

        // Fermer Neo4j
        await closeNeo4j();

        console.log("Connexion Neo4j fermee");

        // Fermer MongoDB
        await mongoose.disconnect();

        console.log("Connexion MongoDB fermee");

        console.log("Arret propre termine");

        clearTimeout(forceExit);
        process.exit(exitCode);

    } catch (error) {
        console.error(
            "Erreur pendant l'arret :",
            error.message
        );

        clearTimeout(forceExit);
        process.exit(1);
    }
};

// ==========================================
// 8. SIGNAUX SYSTEME
// ==========================================

process.on("SIGINT", () => {
    void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});

// ==========================================
// 9. DEMARRAGE DU SERVEUR
// ==========================================

const startServer = async () => {
    try {
        // Connexion MongoDB
        await connectMongoDB();

        // Creation des index de synchronisation
        await Sync.createIndexes();

        console.log("Index de synchronisation verifies");

        // Demarrage HTTP
        server = app.listen(PORT, () => {
            console.log("==============================");
            console.log("BIBLIOTHEQUE UNIVERSITAIRE");
            console.log("==============================");
            console.log(
                `Serveur : http://localhost:${PORT}`
            );
            console.log(
                `Health  : http://localhost:${PORT}/api/health`
            );
            console.log("==============================");

            // Demarrage automatique du worker
            startSyncWorker();
        });

        server.on("error", (error) => {
            console.error(
                "Erreur serveur :",
                error.message
            );

            void shutdown("SERVER_ERROR", 1);
        });

    } catch (error) {
        console.error(
            "Erreur de demarrage :",
            error.message
        );

        await shutdown("STARTUP_ERROR", 1);
    }
};

startServer();

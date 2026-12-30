import "dotenv/config";
import mongoose from "mongoose";

import Sync from "./models/Sync.js";

import {
    processSyncBatch,
    getSyncWorkerStatus
} from "./workers/syncWorker.js";

import {
    closeNeo4j,
    getNeo4jSession
} from "./config/neo4j.js";

// ========================================
// STATISTIQUES MONGODB
// ========================================

const afficherStatistiquesMongo = async () => {

    const pending = await Sync.countDocuments({
        etat: "pending"
    });

    const synced = await Sync.countDocuments({
        etat: "synced"
    });

    const error = await Sync.countDocuments({
        etat: "error"
    });

    console.table({
        pending,
        synced,
        error,
        total: pending + synced + error
    });

    return {
        pending,
        synced,
        error
    };
};

// ========================================
// STATISTIQUES NEO4J
// ========================================

const afficherStatistiquesNeo4j = async () => {

    const session = getNeo4jSession();

    try {

        const nodes = await session.run(
            `
            MATCH (n)
            UNWIND labels(n) AS type
            RETURN type, count(*) AS total
            ORDER BY type
            `
        );

        console.log("NOEUDS NEO4J");

        console.table(
            nodes.records.map(record => ({
                type: record.get("type"),
                total: record.get("total").toNumber()
            }))
        );

        const relations = await session.run(
            `
            MATCH ()-[r]->()
            RETURN type(r) AS type,
                   count(r) AS total
            ORDER BY type
            `
        );

        console.log("RELATIONS NEO4J");

        console.table(
            relations.records.map(record => ({
                type: record.get("type"),
                total: record.get("total").toNumber()
            }))
        );

    } finally {

        await session.close();
    }
};

// ========================================
// TEST PRINCIPAL
// ========================================

const testSyncWorker = async () => {

    try {

        if (!process.env.MONGODB_URI) {

            throw new Error(
                "MONGODB_URI absente du fichier .env"
            );
        }

        await mongoose.connect(
            process.env.MONGODB_URI
        );

        console.log("MongoDB connecte");
        console.log(
            "Base :", mongoose.connection.name
        );

        console.log("==============================");
        console.log("AVANT SYNCHRONISATION");
        console.log("==============================");

        await afficherStatistiquesMongo();

        // Limite de securite pour eviter
        // une boucle infinie

        const MAX_CYCLES = 100;

        for (let i = 1; i <= MAX_CYCLES; i++) {

            const remaining =
                await Sync.countDocuments({
                    etat: {
                        $in: ["pending", "error"]
                    }
                });

            if (remaining === 0) {
                break;
            }

            console.log(`\nCYCLE ${i}`);

            const result = await processSyncBatch();

            console.log(result);

            if (
                result.error ||
                result.skipped ||
                result.succeeded === 0
            ) {

                console.error(
                    "Arret : aucun progres possible"
                );

                break;
            }
        }

        console.log("==============================");
        console.log("APRES SYNCHRONISATION");
        console.log("==============================");

        const stats =
            await afficherStatistiquesMongo();

        console.log("STATISTIQUES DU WORKER");

        console.table(getSyncWorkerStatus());

        await afficherStatistiquesNeo4j();

        if (stats.pending === 0 && stats.error === 0) {

            console.log("==============================");
            console.log("SYNCHRONISATION COMPLETE OK");
            console.log("==============================");

        } else {

            console.error(
                "Des evenements restent a synchroniser"
            );

            process.exitCode = 1;
        }

    } catch (error) {

        console.error(
            "ERREUR :", error.message
        );

        process.exitCode = 1;

    } finally {

        try {

            await closeNeo4j();

        } finally {

            await mongoose.disconnect();
        }
    }
};

testSyncWorker();
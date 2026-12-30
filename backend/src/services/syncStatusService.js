
import mongoose from "mongoose";

import Sync from "../models/Sync.js";

import {
    getNeo4jSession
} from "../config/neo4j.js";

import {
    getSyncWorkerStatus
} from "../workers/syncWorker.js";

// ========================================
// VERIFIER LA CONNEXION NEO4J
// ========================================

const verifierConnexionNeo4j = async () => {

    const session = getNeo4jSession();

    try {

        await session.executeRead(
            async (tx) => {
                await tx.run("RETURN 1 AS status");
            },
            {
                timeout: 5000
            }
        );

        return true;

    } catch (error) {

        console.error(
            "[SYNC STATUS] Neo4j indisponible :",
            error.message
        );

        return false;

    } finally {

        await session.close();
    }
};

// ========================================
// STATISTIQUES DE SYNCHRONISATION
// ========================================

export const getSyncStatus = async () => {

    const mongodbConnected =
        mongoose.connection.readyState === 1;

    // Statistiques persistantes dans MongoDB

    const statistiques = await Sync.aggregate([
        {
            $group: {
                _id: "$etat",
                total: {
                    $sum: 1
                }
            }
        }
    ]);

    const compteurs = {
        pending: 0,
        synced: 0,
        error: 0
    };

    for (const item of statistiques) {

        if (
            Object.hasOwn(compteurs, item._id)
        ) {
            compteurs[item._id] = item.total;
        }
    }

    const total =
        compteurs.pending +
        compteurs.synced +
        compteurs.error;

    // Pourcentage de synchronisation

    const pourcentage = total === 0
        ? 100
        : Number(
            (
                compteurs.synced / total * 100
            ).toFixed(2)
        );

    // Derniere synchronisation connue

    const derniereSync = await Sync.findOne({
        etat: "synced",
        dateSynchronisation: {
            $ne: null
        }
    })
        .sort({
            dateSynchronisation: -1
        })
        .select("dateSynchronisation")
        .lean();

    // Etat actuel de Neo4j

    const neo4jConnected =
        await verifierConnexionNeo4j();

    // Etat du worker automatique

    const worker = getSyncWorkerStatus();

    // Determiner si les recommandations
    // risquent d'etre obsoletes

    const stale =
        !mongodbConnected ||
        !neo4jConnected ||
        compteurs.pending > 0 ||
        compteurs.error > 0;

    // Etat global

    let status = "healthy";

    if (!mongodbConnected || !neo4jConnected) {

        status = "degraded";

    } else if (compteurs.error > 0) {

        status = "degraded";

    } else if (compteurs.pending > 0) {

        status = "synchronizing";
    }

    return {

        status,

        databases: {

            mongodb: {
                connected: mongodbConnected
            },

            neo4j: {
                connected: neo4jConnected
            }
        },

        synchronization: {

            total,

            pending: compteurs.pending,

            synced: compteurs.synced,

            error: compteurs.error,

            percentage: pourcentage,

            lastSynchronization:
                derniereSync?.dateSynchronisation ||
                null
        },

        recommendations: {

            stale,

            message: stale
                ? "Les recommandations peuvent etre obsoletes"
                : "Aucun retard de synchronisation detecte"
        },

        worker: {

            started: worker.started,

            running: worker.running,

            schemaReady: worker.schemaReady,

            interval: worker.interval,

            batchSize: worker.batchSize,

            lastExecution: worker.lastExecution,

            lastSuccess: worker.lastSuccess,

            hasError: Boolean(worker.lastError),

            totalProcessed: worker.totalProcessed,

            totalSucceeded: worker.totalSucceeded,

            totalFailed: worker.totalFailed
        },

        timestamp: new Date()
    };
};

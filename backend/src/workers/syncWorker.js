
import "dotenv/config";

import Sync from "../models/Sync.js";

import {
    synchroniserEvenement
} from "../services/graphSyncService.js";

import {
    connectNeo4j
} from "../config/neo4j.js";

import {
    initializeNeo4jSchema
} from "../config/neo4jSchema.js";

// ========================================
// CONFIGURATION
// ========================================

const readPositiveInteger = (value, fallback) => {

    const number = Number(value);

    return Number.isSafeInteger(number) && number > 0
        ? number
        : fallback;
};

const INTERVAL = readPositiveInteger(
    process.env.SYNC_INTERVAL_MS,
    5000
);

const BATCH_SIZE = readPositiveInteger(
    process.env.SYNC_BATCH_SIZE,
    50
);

// ========================================
// ETAT DU WORKER
// ========================================

let timer = null;
let isRunning = false;
let isStarted = false;
let schemaReady = false;
let currentCycle = null;

let lastExecution = null;
let lastSuccess = null;
let lastError = null;

let totalProcessed = 0;
let totalSucceeded = 0;
let totalFailed = 0;

let prioritePending = true;

// ========================================
// SELECTION EQUITABLE DES EVENEMENTS
// ========================================

const recupererEvenements = async () => {

    const maintenant = new Date();

    const pending = await Sync.find({

        etat: "pending"

    })
        .sort({
            dateModification: 1,
            _id: 1
        })
        .limit(BATCH_SIZE)
        .lean();

    const erreurs = await Sync.find({

        etat: "error",

        $or: [

            {
                prochaineTentative: null
            },

            {
                prochaineTentative: {
                    $lte: maintenant
                }
            }
        ]

    })
        .sort({
            prochaineTentative: 1,
            dateModification: 1,
            _id: 1
        })
        .limit(BATCH_SIZE)
        .lean();

    const events = [];

    let indexPending = 0;
    let indexError = 0;

    let choisirPending = prioritePending;

    prioritePending = !prioritePending;

    while (

        events.length < BATCH_SIZE &&

        (
            indexPending < pending.length ||
            indexError < erreurs.length
        )

    ) {

        if (
            choisirPending &&
            indexPending < pending.length
        ) {

            events.push(
                pending[indexPending++]
            );

        } else if (
            !choisirPending &&
            indexError < erreurs.length
        ) {

            events.push(
                erreurs[indexError++]
            );

        } else if (
            indexPending < pending.length
        ) {

            events.push(
                pending[indexPending++]
            );

        } else {

            events.push(
                erreurs[indexError++]
            );
        }

        choisirPending = !choisirPending;
    }

    return events;
};

// ========================================
// TRAITEMENT D'UN LOT
// ========================================

export const processSyncBatch = async () => {

    if (isRunning) {

        return {
            skipped: true,
            reason: "Worker deja en cours"
        };
    }

    isRunning = true;

    const stats = {
        processed: 0,
        succeeded: 0,
        failed: 0
    };

    // Eviter de tester 50 fois une connexion
    // indisponible dans le meme cycle.

    let erreurSchemaCycle = null;

    const garantirSchemaNeo4j = async () => {

        if (schemaReady) {
            return;
        }

        if (erreurSchemaCycle) {
            throw erreurSchemaCycle;
        }

        try {

            console.log(
                "[SYNC] Verification de Neo4j"
            );

            await connectNeo4j();

            await initializeNeo4jSchema();

            schemaReady = true;

            console.log(
                "[SYNC] Schema Neo4j disponible"
            );

        } catch (error) {

            schemaReady = false;

            erreurSchemaCycle = error;

            lastError = error.message;

            console.warn(
                "[SYNC] Neo4j indisponible :",
                error.message
            );

            // Interdire la transaction metier.

            throw error;
        }
    };

    try {

        lastExecution = new Date();

        const events = await recupererEvenements();

        if (events.length === 0) {
            return stats;
        }

        // Verifier le schema au debut de chaque lot.

        schemaReady = false;

        console.log(
            `[SYNC] ${events.length} evenement(s) a traiter`
        );

        // Traitement sequentiel

        for (const event of events) {

            stats.processed++;
            totalProcessed++;

            try {

                const success =
                    await synchroniserEvenement(
                        event,
                        garantirSchemaNeo4j
                    );

                if (success) {

                    stats.succeeded++;
                    totalSucceeded++;

                    lastSuccess = new Date();

                } else {

                    stats.failed++;
                    totalFailed++;

                    lastError =
                        erreurSchemaCycle?.message ||
                        "Echec de synchronisation";

                    schemaReady = false;
                }

            } catch (error) {

                stats.failed++;
                totalFailed++;

                lastError = error.message;

                schemaReady = false;

                console.error(
                    "[SYNC EVENT ERROR]",
                    event._id.toString(),
                    error.message
                );
            }

            // Continuer avec les autres evenements.
            // Une erreur individuelle ne doit pas
            // interrompre tout le lot.
        }

        if (stats.failed === 0) {
            lastError = null;
        }

        console.log(
            `[SYNC] Traites : ${stats.processed}`
        );

        console.log(
            `[SYNC] Reussis : ${stats.succeeded}`
        );

        console.log(
            `[SYNC] Echoues : ${stats.failed}`
        );

        return stats;

    } catch (error) {

        lastError = error.message;

        schemaReady = false;

        console.error(
            "[SYNC WORKER ERROR]",
            error.message
        );

        return {
            ...stats,
            error: error.message
        };

    } finally {

        isRunning = false;
    }
};

// ========================================
// PLANIFICATION AUTOMATIQUE
// ========================================

const scheduleNextCycle = () => {

    if (!isStarted) {
        return;
    }

    timer = setTimeout(
        runCycle,
        INTERVAL
    );
};

const runCycle = async () => {

    if (!isStarted) {
        return;
    }

    currentCycle = processSyncBatch();

    try {

        await currentCycle;

    } finally {

        currentCycle = null;

        scheduleNextCycle();
    }
};

// ========================================
// DEMARRER LE WORKER
// ========================================

export const startSyncWorker = () => {

    if (isStarted) {

        console.log(
            "[SYNC] Worker deja demarre"
        );

        return;
    }

    if (process.env.SYNC_ENABLED === "false") {

        console.log(
            "[SYNC] Worker desactive"
        );

        return;
    }

    isStarted = true;

    console.log(
        "[SYNC] Worker demarre"
    );

    console.log(
        `[SYNC] Intervalle : ${INTERVAL} ms`
    );

    console.log(
        `[SYNC] Taille du lot : ${BATCH_SIZE}`
    );

    void runCycle();
};

// ========================================
// ARRETER LE WORKER
// ========================================

export const stopSyncWorker = async () => {

    isStarted = false;

    if (timer) {

        clearTimeout(timer);

        timer = null;
    }

    if (currentCycle) {

        await currentCycle;
    }

    console.log(
        "[SYNC] Worker arrete"
    );
};

// ========================================
// ETAT DE SYNCHRONISATION
// ========================================

export const getSyncWorkerStatus = () => {

    return {

        started: isStarted,

        running: isRunning,

        schemaReady,

        interval: INTERVAL,

        batchSize: BATCH_SIZE,

        lastExecution,

        lastSuccess,

        lastError,

        totalProcessed,

        totalSucceeded,

        totalFailed
    };
};

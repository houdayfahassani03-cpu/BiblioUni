
import "dotenv/config";
import mongoose from "mongoose";

import Lecteur from "../models/Lecteur.js";
import Livre from "../models/Livre.js";
import Theme from "../models/Theme.js";
import Emprunt from "../models/Emprunt.js";
import Appreciation from "../models/Appreciation.js";
import Sync from "../models/Sync.js";

import {
    upsertLecteur,
    deleteLecteur,
    upsertLivre,
    deleteLivre,
    upsertTheme,
    deleteTheme,
    syncLivreThemes,
    syncLecture,
    syncAppreciation
} from "./graphService.js";

import {
    executeVersionedTransaction
} from "./graphTransactionService.js";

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

const RETRY_BASE_MS = readPositiveInteger(
    process.env.SYNC_RETRY_BASE_MS,
    5000
);

const RETRY_MAX_MS = readPositiveInteger(
    process.env.SYNC_RETRY_MAX_MS,
    300000
);

const MONGO_COMMIT_TIMEOUT = readPositiveInteger(
    process.env.SYNC_MONGO_COMMIT_TIMEOUT_MS,
    10000
);

// ========================================
// RETRY BACKOFF
// ========================================

export const calculerDelaiRetry = (tentative) => {

    const exposant = Math.min(
        Math.max(tentative - 1, 0),
        30
    );

    return Math.min(
        RETRY_BASE_MS * Math.pow(2, exposant),
        RETRY_MAX_MS
    );
};

// ========================================
// VERIFICATION NEO4J
// ========================================

const verifierNeo4j = async () => {

    await connectNeo4j();

    await initializeNeo4jSchema();
};

// ========================================
// LECTEUR
// ========================================

export const synchroniserLecteur = async (
    id,
    tx,
    mongoSession
) => {

    const lecteur = await Lecteur.findById(id)
        .session(mongoSession)
        .lean();

    if (!lecteur) {

        await deleteLecteur(id, tx);

        return false;
    }

    await upsertLecteur(lecteur, tx);

    return true;
};

// ========================================
// THEME
// ========================================

export const synchroniserTheme = async (
    id,
    tx,
    mongoSession
) => {

    const theme = await Theme.findById(id)
        .session(mongoSession)
        .lean();

    if (!theme) {

        await deleteTheme(id, tx);

        return false;
    }

    await upsertTheme(theme, tx);

    return true;
};

// ========================================
// LIVRE
// ========================================

export const synchroniserLivre = async (
    id,
    tx,
    mongoSession
) => {

    const livre = await Livre.findById(id)
        .session(mongoSession)
        .lean();

    if (!livre) {

        await deleteLivre(id, tx);

        return false;
    }

    const themeIds = livre.themeIds || [];

    for (const themeId of themeIds) {

        const existe = await synchroniserTheme(
            themeId,
            tx,
            mongoSession
        );

        if (!existe) {

            throw new Error(
                `Theme introuvable : ${themeId}`
            );
        }
    }

    await upsertLivre(livre, tx);

    await syncLivreThemes(
        livre._id,
        themeIds,
        tx
    );

    return true;
};

// ========================================
// RECALCUL DES LECTURES
// ========================================

export const recalculerLecture = async (
    lecteurId,
    livreId,
    tx,
    mongoSession
) => {

    const lecteurExiste =
        await synchroniserLecteur(
            lecteurId,
            tx,
            mongoSession
        );

    const livreExiste =
        await synchroniserLivre(
            livreId,
            tx,
            mongoSession
        );

    if (!lecteurExiste || !livreExiste) {
        return;
    }

    const filtre = {
        lecteurId,
        livreId,
        statut: "retourne"
    };

    const nombreLectures =
        await Emprunt.countDocuments(filtre)
            .session(mongoSession);

    const derniereLecture =
        await Emprunt.findOne(filtre)
            .sort({
                dateRetourEffective: -1
            })
            .session(mongoSession)
            .lean();

    await syncLecture(
        lecteurId,
        livreId,
        nombreLectures,
        derniereLecture?.dateRetourEffective || null,
        tx
    );
};

// ========================================
// EMPRUNT
// ========================================

export const synchroniserEmprunt = async (
    event,
    tx,
    mongoSession
) => {

    const emprunt = await Emprunt.findById(
        event.entiteId
    )
        .session(mongoSession)
        .lean();

    if (!emprunt) {

        if (
            event.payload?.lecteurId &&
            event.payload?.livreId
        ) {

            await recalculerLecture(
                event.payload.lecteurId,
                event.payload.livreId,
                tx,
                mongoSession
            );
        }

        return;
    }

    await recalculerLecture(
        emprunt.lecteurId,
        emprunt.livreId,
        tx,
        mongoSession
    );
};

// ========================================
// APPRECIATION
// ========================================

export const synchroniserAppreciation = async (
    event,
    tx,
    mongoSession
) => {

    const appreciation =
        await Appreciation.findById(event.entiteId)
            .session(mongoSession)
            .lean();

    const lecteurId =
        appreciation?.lecteurId ||
        event.payload?.lecteurId;

    const livreId =
        appreciation?.livreId ||
        event.payload?.livreId;

    if (!lecteurId || !livreId) {

        throw new Error(
            "Payload appreciation incomplet"
        );
    }

    const lecteurExiste =
        await synchroniserLecteur(
            lecteurId,
            tx,
            mongoSession
        );

    const livreExiste =
        await synchroniserLivre(
            livreId,
            tx,
            mongoSession
        );

    if (!lecteurExiste || !livreExiste) {
        return;
    }

    const existe = await Appreciation.exists({
        lecteurId,
        livreId
    }).session(mongoSession);

    await syncAppreciation(
        lecteurId,
        livreId,
        Boolean(existe),
        tx
    );
};

// ========================================
// TRAITEMENT DES EVENEMENTS
// ========================================

export const traiterEvenement = async (
    event,
    tx,
    mongoSession
) => {

    switch (event.typeEntite) {

        case "lecteur":

            await synchroniserLecteur(
                event.entiteId,
                tx,
                mongoSession
            );

            break;

        case "theme":

            await synchroniserTheme(
                event.entiteId,
                tx,
                mongoSession
            );

            break;

        case "livre":

            await synchroniserLivre(
                event.entiteId,
                tx,
                mongoSession
            );

            break;

        case "emprunt":

            await synchroniserEmprunt(
                event,
                tx,
                mongoSession
            );

            break;

        case "appreciation":

            await synchroniserAppreciation(
                event,
                tx,
                mongoSession
            );

            break;

        default:

            throw new Error(
                `Type inconnu : ${event.typeEntite}`
            );
    }
};

// ========================================
// LECTURE TRANSACTIONNELLE MONGODB
// ========================================

const traiterAvecSnapshot = async (event, tx) => {

    const mongoSession = await mongoose.startSession();

    try {

        mongoSession.startTransaction({

            readConcern: {
                level: "snapshot"
            },

            readPreference: "primary",

            maxCommitTimeMS: MONGO_COMMIT_TIMEOUT
        });

        console.log(
            "[MONGO TX] Snapshot demarre"
        );

        await traiterEvenement(
            event,
            tx,
            mongoSession
        );

        console.log(
            "[MONGO TX] Confirmation du snapshot"
        );

        await mongoSession.commitTransaction();

        console.log(
            "[MONGO TX] Snapshot termine"
        );

    } catch (error) {

        if (mongoSession.inTransaction()) {

            try {

                await mongoSession.abortTransaction();

            } catch (abortError) {

                console.error(
                    "[MONGO TX ABORT ERROR]",
                    abortError.message
                );
            }
        }

        throw error;

    } finally {

        await mongoSession.endSession();
    }
};

// ========================================
// SYNCHRONISATION VERSIONNEE
// ========================================

export const synchroniserEvenement = async (
    event,
    avantSynchronisation = verifierNeo4j
) => {

    const debut = Date.now();

    const filtre = {

        _id: event._id,

        version: event.version,

        etat: {
            $in: ["pending", "error"]
        }
    };

    // Enregistrer la tentative avant le traitement

    const tentative = await Sync.findOneAndUpdate(

        filtre,

        {
            $inc: {
                nombreTentatives: 1
            },

            $set: {
                derniereTentative: new Date()
            }
        },

        {
            returnDocument: "after"
        }

    ).lean();

    if (!tentative) {
        return true;
    }

    try {

        console.log(
            "[SYNC START]",
            event.typeEntite,
            event.entiteId.toString(),
            `tentative ${tentative.nombreTentatives}`
        );

        // Verification obligatoire.
        // Une erreur interdit la transaction metier.

        await avantSynchronisation();

        // La session MongoDB est creee seulement
        // lorsque la version doit etre appliquee.

        const result =
            await executeVersionedTransaction(

                event,

                async (tx) => {

                    await traiterAvecSnapshot(
                        event,
                        tx
                    );
                }
            );

        // Neo4j a confirme sa transaction.
        // Confirmer maintenant dans MongoDB.

        console.log(
            "[SYNC ACK] Confirmation MongoDB"
        );

        await Sync.updateOne(

            filtre,

            {
                $set: {

                    etat: "synced",

                    dateSynchronisation: new Date(),

                    prochaineTentative: null,

                    derniereErreur: null
                }
            }
        );

        const label = result.skipped
            ? "[SYNC SKIP]"
            : "[SYNC OK]";

        console.log(
            `${label} ${event.typeEntite}`,
            event.entiteId.toString(),
            `v${event.version}`,
            `tentative ${tentative.nombreTentatives}`,
            `${Date.now() - debut} ms`
        );

        return true;

    } catch (error) {

        const delai = calculerDelaiRetry(
            tentative.nombreTentatives
        );

        const prochaineTentative = new Date(
            Date.now() + delai
        );

        const message = String(
            error.message || error
        ).slice(0, 2000);

        // Conserver l'evenement et planifier le retry

        await Sync.updateOne(

            filtre,

            {
                $set: {

                    etat: "error",

                    derniereErreur: message,

                    prochaineTentative
                }
            }
        );

        console.error(
            `[SYNC ERROR] ${event.typeEntite}`,
            event.entiteId.toString(),
            message
        );

        console.log(
            `[SYNC RETRY] Nouvelle tentative dans ${delai / 1000}s`
        );

        return false;
    }
};

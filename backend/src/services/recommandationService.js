
import mongoose from "mongoose";

import Lecteur from "../models/Lecteur.js";
import Livre from "../models/Livre.js";
import Emprunt from "../models/Emprunt.js";
import Appreciation from "../models/Appreciation.js";
import Sync from "../models/Sync.js";

import AppError from "../utils/AppError.js";

import {
    getLecturesCommunes,
    getLecteursSimilaires,
    getThemesFavoris
} from "./recommandationGraphService.js";

// ========================================
// VERIFIER L'EXISTENCE DU LECTEUR
// ========================================

const verifierLecteur = async (lecteurId) => {

    if (!mongoose.isValidObjectId(lecteurId)) {

        throw new AppError(
            "Identifiant du lecteur invalide",
            400
        );
    }

    const lecteur = await Lecteur
        .findById(lecteurId)
        .select("nom")
        .lean();

    if (!lecteur) {

        throw new AppError(
            "Lecteur introuvable",
            404
        );
    }

    return lecteur;
};

// ========================================
// ETAT DE FRAICHEUR DU GRAPHE
// ========================================

const verifierFraicheur = async () => {

    const evenementNonSynchronise =
        await Sync.exists({

            etat: {
                $in: ["pending", "error"]
            }

        });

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

    return {

        stale: Boolean(evenementNonSynchronise),

        lastSynchronization:
            derniereSync?.dateSynchronisation ||
            null
    };
};

// ========================================
// FILTRAGE ET ENRICHISSEMENT MONGODB
// ========================================

const enrichirRecommandations = async (

    lecteurId,
    candidats,
    limit,
    exclureApprecies = false

) => {

    if (candidats.length === 0) {
        return [];
    }

    // Supprimer les identifiants invalides
    // et les doublons

    const candidatsUniques = new Map();

    for (const candidat of candidats) {

        if (
            typeof candidat.livreId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(
                candidat.livreId
            )
        ) {
            continue;
        }

        if (
            !Number.isSafeInteger(candidat.score) ||
            candidat.score <= 0
        ) {
            continue;
        }

        const id = candidat.livreId.toLowerCase();

        const ancien = candidatsUniques.get(id);

        if (!ancien || candidat.score > ancien.score) {

            candidatsUniques.set(id, {

                livreId: id,
                score: candidat.score

            });
        }
    }

    const ids = [...candidatsUniques.keys()];

    if (ids.length === 0) {
        return [];
    }

    // Recuperer les livres existants
    // et actuellement disponibles

    const livres = await Livre.find({

        _id: {
            $in: ids
        },

        disponible: true

    })
        .select("titre auteur themeIds disponible")
        .populate("themeIds", "nom")
        .lean();

    // Recuperer les livres deja lus
    // depuis la source de verite MongoDB

    const livresDejaLus = await Emprunt.distinct(

        "livreId",

        {
            lecteurId,

            statut: "retourne",

            livreId: {
                $in: ids
            }
        }
    );

    const exclusions = new Set(

        livresDejaLus.map(id => id.toString())

    );

    // Exclure egalement les livres deja
    // apprecies pour les themes favoris

    if (exclureApprecies) {

        const livresApprecies =
            await Appreciation.distinct(

                "livreId",

                {
                    lecteurId,

                    livreId: {
                        $in: ids
                    }
                }
            );

        for (const id of livresApprecies) {

            exclusions.add(id.toString());

        }
    }

    // Construire les recommandations finales

    const recommandations = livres

        .filter(livre =>

            !exclusions.has(
                livre._id.toString()
            )

        )

        .map(livre => {

            const id = livre._id.toString();

            return {

                livreId: id,

                titre: livre.titre,

                auteur: livre.auteur,

                themes: livre.themeIds,

                disponible: livre.disponible,

                score: candidatsUniques.get(id).score

            };
        });

    // Classement par score decroissant

    recommandations.sort((a, b) =>

        b.score - a.score ||

        a.livreId.localeCompare(b.livreId)

    );

    // Appliquer la limite apres le filtrage

    return recommandations.slice(0, limit);
};

// ========================================
// CONFIGURATION DES ALGORITHMES
// ========================================

const ALGORITHMES = {

    "lectures-communes": {

        executer: getLecturesCommunes,

        exclureApprecies: false

    },

    "lecteurs-similaires": {

        executer: getLecteursSimilaires,

        exclureApprecies: false

    },

    "themes-favoris": {

        executer: getThemesFavoris,

        exclureApprecies: true

    }
};

// ========================================
// EXECUTER UN ALGORITHME
// ========================================

const executerAlgorithme = async (

    lecteurId,
    algorithme,
    limit

) => {

    const configuration = ALGORITHMES[algorithme];

    let candidats;

    try {

        candidats = await configuration.executer(
            lecteurId
        );

    } catch (error) {

        console.error(

            "[RECOMMANDATION NEO4J ERROR]",

            algorithme,

            error.message

        );

        return {

            available: false,

            total: 0,

            data: []

        };
    }

    const recommandations =
        await enrichirRecommandations(

            lecteurId,

            candidats,

            limit,

            configuration.exclureApprecies

        );

    return {

        available: true,

        total: recommandations.length,

        data: recommandations

    };
};

// ========================================
// RECOMMANDATIONS PAR ALGORITHME
// ========================================

export const getRecommandations = async (

    lecteurId,
    algorithme,
    limit = 10

) => {

    if (!Object.hasOwn(ALGORITHMES, algorithme)) {

        throw new AppError(
            "Algorithme inconnu",
            400
        );
    }

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 50
    ) {

        throw new AppError(
            "La limite doit etre comprise entre 1 et 50",
            400
        );
    }

    const lecteur = await verifierLecteur(lecteurId);

    lecteurId = lecteur._id.toString();

    const avant = await verifierFraicheur();

    const resultat = await executerAlgorithme(

        lecteurId,
        algorithme,
        limit

    );

    const apres = await verifierFraicheur();

    const stale =

        avant.stale ||

        apres.stale ||

        !resultat.available ||

        String(avant.lastSynchronization) !==
        String(apres.lastSynchronization);

    return {

        lecteur,

        algorithme,

        available: resultat.available,

        stale,

        lastSynchronization:
            apres.lastSynchronization,

        message: !resultat.available

            ? "Recommandations temporairement indisponibles"

            : stale

                ? "Les recommandations peuvent etre obsoletes"

                : "Aucun retard de synchronisation detecte",

        total: resultat.total,

        data: resultat.data

    };
};

// ========================================
// REGROUPER LES TROIS ALGORITHMES
// ========================================

export const getAllRecommandations = async (

    lecteurId,
    limit = 10

) => {

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 50
    ) {

        throw new AppError(
            "La limite doit etre comprise entre 1 et 50",
            400
        );
    }

    const lecteur = await verifierLecteur(lecteurId);

    lecteurId = lecteur._id.toString();

    const avant = await verifierFraicheur();

    const [

        lecturesCommunes,

        lecteursSimilaires,

        themesFavoris

    ] = await Promise.all([

        executerAlgorithme(
            lecteurId,
            "lectures-communes",
            limit
        ),

        executerAlgorithme(
            lecteurId,
            "lecteurs-similaires",
            limit
        ),

        executerAlgorithme(
            lecteurId,
            "themes-favoris",
            limit
        )

    ]);

    const apres = await verifierFraicheur();

    const available =

        lecturesCommunes.available &&

        lecteursSimilaires.available &&

        themesFavoris.available;

    const stale =

        avant.stale ||

        apres.stale ||

        !available ||

        String(avant.lastSynchronization) !==
        String(apres.lastSynchronization);

    return {

        lecteur,

        available,

        stale,

        lastSynchronization:
            apres.lastSynchronization,

        message: !available

            ? "Certaines recommandations sont indisponibles"

            : stale

                ? "Les recommandations peuvent etre obsoletes"

                : "Aucun retard de synchronisation detecte",

        recommandations: {

            lecturesCommunes,

            lecteursSimilaires,

            themesFavoris

        }

    };
};

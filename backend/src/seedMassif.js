
import "dotenv/config";
import mongoose from "mongoose";
import { createHash } from "node:crypto";

// ==========================================
// CONFIGURATION
// ==========================================

const CONFIG = {
    prefix: "MASSIF-V1",
    lecteurs: 500,
    livres: 200,
    themes: 10,
    empruntsParLivre: 50,
    seed: 42
};

const REFERENCE = new Date("2026-12-24T12:00:00Z");

const JOUR = 24 * 60 * 60 * 1000;

const NOMS_THEMES = [
    "Informatique",
    "Mathematiques",
    "Reseaux",
    "Intelligence artificielle",
    "Bases de donnees",
    "Programmation",
    "Management",
    "Economie",
    "Physique",
    "Communication"
];

// ==========================================
// GENERATEUR PSEUDO-ALEATOIRE
// ==========================================

let randomState = CONFIG.seed;

function random() {
    randomState =
        (Math.imul(1664525, randomState)
        + 1013904223) >>> 0;

    return randomState / 4294967296;
}

function randomInt(min, max) {
    return Math.floor(
        random() * (max - min + 1)
    ) + min;
}

// ==========================================
// IDENTIFIANTS REPRODUCTIBLES
// ==========================================

function objectId(type, index) {

    const hash = createHash("sha256")
        .update(`${CONFIG.prefix}:${type}:${index}`)
        .digest("hex")
        .slice(0, 24);

    return new mongoose.Types.ObjectId(hash);
}

function dateRelative(jours) {

    return new Date(
        REFERENCE.getTime() + jours * JOUR
    );
}

// ==========================================
// EVENEMENTS DE SYNCHRONISATION
// ==========================================

function creerEvenement(typeEntite, entiteId) {

    return {
        _id: objectId(
            "sync",
            `${typeEntite}:${entiteId}`
        ),

        typeEntite,
        entiteId,

        operation: "create",
        version: 1,
        etat: "pending",

        dateModification: new Date(),
        dateSynchronisation: null,

        nombreTentatives: 0,
        derniereTentative: null,
        prochaineTentative: null,
        derniereErreur: null,

        payload: null
    };
}

// ==========================================
// INSERTION TRANSACTIONNELLE
// ==========================================

async function transaction(operation) {

    const session = await mongoose.startSession();

    try {

        await session.withTransaction(
            async () => {
                await operation(session);
            },
            {
                readConcern: {
                    level: "snapshot"
                },

                writeConcern: {
                    w: "majority"
                },

                readPreference: "primary"
            }
        );

    } finally {

        await session.endSession();
    }
}

// ==========================================
// GENERATION DES THEMES
// ==========================================

async function creerThemes(db) {

    const themes = NOMS_THEMES.map((nom, index) => ({

        _id: objectId("theme", index),

        nom: `${CONFIG.prefix} ${nom}`
    }));

    await transaction(async session => {

        const nouveaux = [];

        for (const theme of themes) {

            const existe = await db
                .collection("themes")
                .findOne(
                    { _id: theme._id },
                    { session }
                );

            if (!existe) {
                nouveaux.push(theme);
            }
        }

        if (nouveaux.length === 0) {
            return;
        }

        await db.collection("themes").insertMany(
            nouveaux,
            { session }
        );

        await db.collection("sync").insertMany(
            nouveaux.map(theme =>
                creerEvenement("theme", theme._id)
            ),
            { session }
        );
    });

    console.log("[OK] 10 themes disponibles");

    return themes;
}

// ==========================================
// GENERATION DES LECTEURS
// ==========================================

async function creerLecteurs(db) {

    const lecteurs = Array.from(
        { length: CONFIG.lecteurs },
        (_, index) => ({

            _id: objectId("lecteur", index),

            nom: `${CONFIG.prefix} Lecteur ${index + 1}`,

            email:
                `massif.lecteur${index + 1}@example.com`,

            revisionReferences: 0
        })
    );

    await transaction(async session => {

        const existants = await db
            .collection("lecteurs")
            .find(
                {
                    _id: {
                        $in: lecteurs.map(l => l._id)
                    }
                },
                { session }
            )
            .project({ _id: 1 })
            .toArray();

        const ids = new Set(
            existants.map(l => l._id.toString())
        );

        const nouveaux = lecteurs.filter(
            l => !ids.has(l._id.toString())
        );

        if (nouveaux.length === 0) {
            return;
        }

        await db.collection("lecteurs").insertMany(
            nouveaux,
            { session }
        );

        await db.collection("sync").insertMany(
            nouveaux.map(lecteur =>
                creerEvenement("lecteur", lecteur._id)
            ),
            { session }
        );
    });

    console.log("[OK] 500 lecteurs disponibles");

    return lecteurs;
}

// ==========================================
// GENERATION D'UN LIVRE
// ==========================================

function genererLivre(index, themes) {

    const themePrincipal =
        themes[index % themes.length];

    const themeSecondaire =
        themes[(index + 3) % themes.length];

    return {

        _id: objectId("livre", index),

        titre: `${CONFIG.prefix} Livre ${index + 1}`,

        auteur: `Auteur ${index % 50 + 1}`,

        themeIds: [
            themePrincipal._id,
            themeSecondaire._id
        ],

        disponible: index >= 80,

        revisionReferences: 0
    };
}

// ==========================================
// GENERATION DES EMPRUNTS D'UN LIVRE
// ==========================================

function genererEmprunts(
    indexLivre,
    livre,
    lecteurs
) {

    const emprunts = [];

    // 49 emprunts historiques par livre.
    // Les periodes ne se chevauchent pas.

    let jourCourant = -350;

    for (let j = 0; j < 49; j++) {

        const lecteur =
            lecteurs[randomInt(
                0,
                lecteurs.length - 1
            )];

        const duree = randomInt(1, 4);

        const dateEmprunt =
            dateRelative(jourCourant);

        const dateRetourEffective =
            dateRelative(jourCourant + duree);

        emprunts.push({

            _id: objectId(
                "emprunt",
                indexLivre * 50 + j
            ),

            lecteurId: lecteur._id,
            livreId: livre._id,

            dateEmprunt,

            dateRetourPrevue:
                dateRelative(jourCourant + 7),

            dateRetourEffective,

            statut: "retourne"
        });

        jourCourant += duree + randomInt(1, 2);
    }

    // Dernier emprunt du livre :
    // 40 en retard, 40 en cours non en retard,
    // 20 annules et 100 retournes.

    const lecteur =
        lecteurs[randomInt(
            0,
            lecteurs.length - 1
        )];

    const dernier = {

        _id: objectId(
            "emprunt",
            indexLivre * 50 + 49
        ),

        lecteurId: lecteur._id,
        livreId: livre._id,

        dateEmprunt: dateRelative(-15),

        dateRetourPrevue: dateRelative(-8),

        dateRetourEffective: null,

        statut: "en_cours"
    };

    if (indexLivre < 40) {

        // Emprunt en retard.

    } else if (indexLivre < 80) {

        dernier.dateEmprunt = dateRelative(-2);
        dernier.dateRetourPrevue = dateRelative(12);

    } else if (indexLivre < 100) {

        dernier.statut = "annule";

    } else {

        dernier.statut = "retourne";

        dernier.dateRetourEffective =
            dateRelative(-10);
    }

    emprunts.push(dernier);

    return emprunts;
}

// ==========================================
// INSERTION DES LIVRES ET EMPRUNTS
// ==========================================

async function creerLivresEtEmprunts(
    db,
    themes,
    lecteurs
) {

    let inseres = 0;
    let ignores = 0;

    for (let i = 0; i < CONFIG.livres; i++) {

        const livre = genererLivre(i, themes);

        const emprunts = genererEmprunts(
            i,
            livre,
            lecteurs
        );

        const evenements = [

            creerEvenement("livre", livre._id),

            ...emprunts.map(emprunt =>
                creerEvenement(
                    "emprunt",
                    emprunt._id
                )
            )
        ];

        const ajoute = await (async () => {

            let nouveau = false;

            await transaction(async session => {

                nouveau = false;

                const existe = await db
                    .collection("livres")
                    .findOne(
                        { _id: livre._id },
                        { session }
                    );

                if (existe) {
                    return;
                }

                await db.collection("livres")
                    .insertOne(
                        livre,
                        { session }
                    );

                await db.collection("emprunts")
                    .insertMany(
                        emprunts,
                        { session }
                    );

                await db.collection("sync")
                    .insertMany(
                        evenements,
                        { session }
                    );

                nouveau = true;
            });

            return nouveau;
        })();

        if (ajoute) {

            inseres += emprunts.length;

        } else {

            ignores += emprunts.length;
        }

        if ((i + 1) % 10 === 0) {

            const progression = Math.round(
                (i + 1) / CONFIG.livres * 100
            );

            console.log(
                `[${progression}%] ` +
                `${i + 1}/${CONFIG.livres} livres | ` +
                `${inseres} emprunts inseres | ` +
                `${ignores} ignores`
            );
        }
    }

    return { inseres, ignores };
}

// ==========================================
// VERIFICATION DES DONNEES
// ==========================================

async function verifierDonnees(db) {

    const idsLivres = Array.from(
        { length: CONFIG.livres },
        (_, index) => objectId("livre", index)
    );

    const filtre = {

        livreId: {
            $in: idsLivres
        }
    };

    const [
        lecteurs,
        themes,
        livres,
        emprunts,
        retournes,
        enCours,
        annules,
        retards
    ] = await Promise.all([

        db.collection("lecteurs").countDocuments({
            nom: /^MASSIF-V1 Lecteur /
        }),

        db.collection("themes").countDocuments({
            nom: /^MASSIF-V1 /
        }),

        db.collection("livres").countDocuments({
            _id: { $in: idsLivres }
        }),

        db.collection("emprunts").countDocuments(
            filtre
        ),

        db.collection("emprunts").countDocuments({
            ...filtre,
            statut: "retourne"
        }),

        db.collection("emprunts").countDocuments({
            ...filtre,
            statut: "en_cours"
        }),

        db.collection("emprunts").countDocuments({
            ...filtre,
            statut: "annule"
        }),

        db.collection("emprunts").countDocuments({
            ...filtre,
            statut: "en_cours",
            dateRetourPrevue: {
                $lt: new Date()
            }
        })
    ]);

    console.table({

        lecteurs,
        themes,
        livres,
        emprunts,
        retournes,
        enCours,
        annules,
        retards
    });

    if (
        lecteurs !== 500 ||
        themes !== 10 ||
        livres !== 200 ||
        emprunts !== 10000 ||
        retournes !== 9900 ||
        enCours !== 80 ||
        annules !== 20
    ) {

        throw new Error(
            "Les quantites generees sont incorrectes"
        );
    }
}

// ==========================================
// PROGRAMME PRINCIPAL
// ==========================================

async function main() {

    const debut = Date.now();

    try {

        console.log("==============================");
        console.log("GENERATION MASSIVE MONGODB");
        console.log("==============================");

        await mongoose.connect(
            process.env.MONGODB_URI
        );

        const db = mongoose.connection.db;

        if (db.databaseName !== "g03_bibliotheque") {

            throw new Error(
                "Base MongoDB incorrecte"
            );
        }

        console.log(
            "Base :", db.databaseName
        );

        const themes = await creerThemes(db);

        const lecteurs = await creerLecteurs(db);

        const resultat =
            await creerLivresEtEmprunts(
                db,
                themes,
                lecteurs
            );

        await verifierDonnees(db);

        console.log(
            "Emprunts inseres :", resultat.inseres
        );

        console.log(
            "Emprunts ignores :", resultat.ignores
        );

        console.log(
            "Duree :",
            ((Date.now() - debut) / 1000)
                .toFixed(2),
            "secondes"
        );

        console.log(
            "[OK] GENERATION TERMINEE"
        );

    } catch (error) {

        console.error(
            "[ERREUR]", error.message
        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();
    }
}

main();

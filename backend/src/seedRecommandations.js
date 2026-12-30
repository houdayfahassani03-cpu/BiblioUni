
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";

const API = "http://127.0.0.1:5001/api";

const prefix = `REC-${randomUUID().slice(0, 8)}`;

const fichier = `seed-${prefix}.json`;

const donnees = {
    prefix,
    lecteurs: {},
    themes: {},
    livres: {},
    emprunts: [],
    appreciations: []
};

// ========================================
// SAUVEGARDER LES IDENTIFIANTS
// ========================================

const sauvegarder = () => {

    writeFileSync(
        fichier,
        JSON.stringify(donnees, null, 2),
        "utf8"
    );

};

// ========================================
// CLIENT API REST
// ========================================

const request = async (
    endpoint,
    method = "GET",
    body = null
) => {

    const options = {
        method,
        headers: {
            "Content-Type": "application/json"
        },
        signal: AbortSignal.timeout(30000)
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }
console.log(`[HTTP] ${method} ${API}${endpoint}`);
    const response = await fetch(
        `${API}${endpoint}`,
        options
    );

    const result = await response.json();

    if (!response.ok || !result.success) {

        throw new Error(
            `${method} ${endpoint} : ` +
            (result.message || response.status)
        );

    }

    return result.data;
};

// ========================================
// CREER LES LECTEURS
// ========================================

const creerLecteurs = async () => {

    console.log("\n=== CREATION DES LECTEURS ===");

    const noms = [
        "Houdayfa",
        "Ahmed",
        "Sara",
        "Yassine"
    ];

    for (const nom of noms) {

        const lecteur = await request(
            "/lecteurs",
            "POST",
            {
                nom: `${prefix} ${nom}`,
                email:
                    `${prefix.toLowerCase()}.` +
                    `${nom.toLowerCase()}@example.com`
            }
        );

        donnees.lecteurs[nom] = lecteur._id;

        sauvegarder();

        console.log(`[OK] Lecteur : ${nom}`);
    }
};

// ========================================
// CREER LES THEMES
// ========================================

const creerThemes = async () => {

    console.log("\n=== CREATION DES THEMES ===");

    const noms = [
        "Informatique",
        "Programmation",
        "Reseaux"
    ];

    for (const nom of noms) {

        const theme = await request(
            "/themes",
            "POST",
            {
                nom: `${prefix} ${nom}`
            }
        );

        donnees.themes[nom] = theme._id;

        sauvegarder();

        console.log(`[OK] Theme : ${nom}`);
    }
};

// ========================================
// CREER LES LIVRES
// ========================================

const creerLivres = async () => {

    console.log("\n=== CREATION DES LIVRES ===");

    const livres = [

        {
            titre: "Clean Code",
            auteur: "Robert C. Martin",
            themes: [
                "Informatique",
                "Programmation"
            ]
        },

        {
            titre: "Python",
            auteur: "Auteur Test Python",
            themes: [
                "Informatique",
                "Programmation"
            ]
        },

        {
            titre: "JavaScript",
            auteur: "Auteur Test JavaScript",
            themes: [
                "Informatique",
                "Programmation"
            ]
        },

        {
            titre: "MongoDB",
            auteur: "Auteur Test MongoDB",
            themes: ["Informatique"]
        },

        {
            titre: "Django",
            auteur: "Auteur Test Django",
            themes: [
                "Informatique",
                "Programmation"
            ]
        },

        {
            titre: "Cisco",
            auteur: "Auteur Test Cisco",
            themes: ["Reseaux"]
        }

    ];

    for (const item of livres) {

        const livre = await request(
            "/livres",
            "POST",
            {
                titre: `${prefix} ${item.titre}`,
                auteur: item.auteur,
                themeIds: item.themes.map(
                    nom => donnees.themes[nom]
                )
            }
        );

        donnees.livres[item.titre] = livre._id;

        sauvegarder();

        console.log(`[OK] Livre : ${item.titre}`);
    }
};

// ========================================
// CREER ET RETOURNER UN EMPRUNT
// ========================================

const creerLecture = async (lecteur, livre) => {

    const dateRetourPrevue = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const emprunt = await request(
        "/emprunts",
        "POST",
        {
            lecteurId: donnees.lecteurs[lecteur],
            livreId: donnees.livres[livre],
            dateRetourPrevue
        }
    );

    const suivi = {
        id: emprunt._id,
        lecteur,
        livre,
        statut: "en_cours"
    };

    donnees.emprunts.push(suivi);

    sauvegarder();

    await request(
        `/emprunts/${emprunt._id}/retour`,
        "PATCH"
    );

    suivi.statut = "retourne";

    sauvegarder();

    console.log(
        `[OK] ${lecteur} a lu ${livre}`
    );
};

// ========================================
// CREER L'HISTORIQUE DES LECTURES
// ========================================

const creerLectures = async () => {

    console.log("\n=== CREATION DES LECTURES ===");

    const historique = {

        Houdayfa: [
            "Clean Code",
            "Python"
        ],

        Ahmed: [
            "Clean Code",
            "Python",
            "JavaScript",
            "MongoDB"
        ],

        Sara: [
            "Clean Code",
            "Python",
            "JavaScript",
            "Django"
        ],

        Yassine: [
            "Clean Code",
            "MongoDB",
            "Cisco"
        ]

    };

    for (const [lecteur, livres] of
        Object.entries(historique)) {

        for (const livre of livres) {

            await creerLecture(lecteur, livre);

        }
    }
};

// ========================================
// CREER UNE APPRECIATION
// ========================================

const creerAppreciation = async () => {

    console.log("\n=== CREATION DES APPRECIATIONS ===");

    const appreciation = await request(
        "/appreciations",
        "POST",
        {
            lecteurId: donnees.lecteurs.Houdayfa,
            livreId: donnees.livres["Clean Code"]
        }
    );

    donnees.appreciations.push(
        appreciation._id
    );

    sauvegarder();

    console.log("[OK] Houdayfa aime Clean Code");
};

// ========================================
// ATTENDRE LA SYNCHRONISATION
// ========================================

const attendreSynchronisation = async () => {

    console.log("\n=== SYNCHRONISATION NEO4J ===");

    for (let i = 1; i <= 60; i++) {

        const status = await request("/sync/status");

        const {
            pending,
            error,
            synced
        } = status.synchronization;

        console.log(
            `Verification ${i}/60 : ` +
            `pending=${pending}, ` +
            `error=${error}, ` +
            `synced=${synced}`
        );

        if (
            status.databases.neo4j.connected &&
            pending === 0 &&
            error === 0
        ) {

            console.log(
                "[OK] Synchronisation terminee"
            );

            return;
        }

        await new Promise(
            resolve => setTimeout(resolve, 5000)
        );
    }

    throw new Error(
        "Synchronisation non terminee. " +
        "Verifier le worker et Neo4j."
    );
};

// ========================================
// PROGRAMME PRINCIPAL
// ========================================

const main = async () => {

    try {

        console.log("==============================");
        console.log(" GENERATION DES DONNEES REC");
        console.log("==============================");

        console.log(`Prefixe : ${prefix}`);

        sauvegarder();

        const status = await request("/sync/status");

        if (
            status.status !== "healthy" ||
            !status.worker.started
        ) {

            throw new Error(
                "Les bases et le worker doivent etre operationnels"
            );
        }

        await creerLecteurs();

        await creerThemes();

        await creerLivres();

        await creerLectures();

        await creerAppreciation();

        await attendreSynchronisation();

        console.log("\n==============================");
        console.log(" GENERATION TERMINEE");
        console.log("==============================");

        console.log(
            "Lecteurs :",
            Object.keys(donnees.lecteurs).length
        );

        console.log(
            "Themes :",
            Object.keys(donnees.themes).length
        );

        console.log(
            "Livres :",
            Object.keys(donnees.livres).length
        );

        console.log(
            "Emprunts :",
            donnees.emprunts.length
        );

        console.log(
            "Appreciations :",
            donnees.appreciations.length
        );

        console.log(
            "\nID LECTEUR CIBLE :",
            donnees.lecteurs.Houdayfa
        );

        console.log(
            "\nFichier des identifiants :",
            fichier
        );

    } catch (error) {

console.error("\n[ERREUR]", error.message);

console.error("[CAUSE]", error.cause);

console.error("[STACK]", error.stack);
        console.log(
            "Donnees enregistrees dans :",
            fichier
        );

        process.exitCode = 1;
    }
};

main();

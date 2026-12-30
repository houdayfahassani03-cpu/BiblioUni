import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const API = "http://127.0.0.1:5001/api";

const fichier =
    process.argv[2] || "seed-REC-cb9aef14.json";

let testsReussis = 0;
let testsEchoues = 0;

// ========================================
// CHARGEMENT DES DONNEES
// ========================================

const seed = JSON.parse(
    readFileSync(fichier, "utf8")
);

const lecteurId = seed.lecteurs.Houdayfa;

const livres = seed.livres;

const base = `/recommandations/${lecteurId}`;

// ========================================
// REQUETE HTTP
// ========================================

async function request(endpoint) {
    const response = await fetch(
        `${API}${endpoint}`,
        {
            signal: AbortSignal.timeout(30000)
        }
    );

    const body = await response.json();

    return {
        status: response.status,
        body
    };
}

// ========================================
// EXECUTION D'UN TEST
// ========================================

async function test(nom, operation) {
    try {
        await operation();

        testsReussis++;

        console.log(`[OK] ${nom}`);
    } catch (error) {
        testsEchoues++;

        console.error(`[ECHEC] ${nom}`);
        console.error(error.message);
    }
}

// ========================================
// VERIFICATION DES SCORES
// ========================================

function verifierScores(resultat, attendus) {
    assert.equal(resultat.available, true);
    assert.equal(resultat.total, attendus.length);

    assert.equal(
        resultat.data.length,
        attendus.length
    );

    const ids = resultat.data.map(
        livre => livre.livreId
    );

    assert.equal(
        new Set(ids).size,
        ids.length,
        "Presence de doublons"
    );

    for (const attendu of attendus) {
        const livre = resultat.data.find(
            element =>
                element.livreId === attendu.id
        );

        assert.ok(
            livre,
            `Livre manquant : ${attendu.nom}`
        );

        assert.equal(
            livre.score,
            attendu.score,
            `Score incorrect : ${attendu.nom}`
        );

        assert.equal(livre.disponible, true);

        assert.ok(livre.titre);
        assert.ok(livre.auteur);
    }

    for (
        let i = 1;
        i < resultat.data.length;
        i++
    ) {
        assert.ok(
            resultat.data[i - 1].score >=
            resultat.data[i].score,
            "Tri des scores incorrect"
        );
    }
}

// ========================================
// RESULTATS ATTENDUS
// ========================================

const lecturesCommunes = [
    {
        nom: "JavaScript",
        id: livres.JavaScript,
        score: 2
    },
    {
        nom: "MongoDB",
        id: livres.MongoDB,
        score: 2
    },
    {
        nom: "Django",
        id: livres.Django,
        score: 1
    },
    {
        nom: "Cisco",
        id: livres.Cisco,
        score: 1
    }
];

const lecteursSimilaires = [
    {
        nom: "JavaScript",
        id: livres.JavaScript,
        score: 2
    },
    {
        nom: "MongoDB",
        id: livres.MongoDB,
        score: 1
    },
    {
        nom: "Django",
        id: livres.Django,
        score: 1
    }
];

const themesFavoris = [
    {
        nom: "JavaScript",
        id: livres.JavaScript,
        score: 2
    },
    {
        nom: "Django",
        id: livres.Django,
        score: 2
    },
    {
        nom: "MongoDB",
        id: livres.MongoDB,
        score: 1
    }
];

// ========================================
// PROGRAMME PRINCIPAL
// ========================================

async function main() {
    console.log("==============================");
    console.log(" TESTS DES RECOMMANDATIONS");
    console.log("==============================");

    console.log("Fichier :", fichier);
    console.log("Lecteur :", lecteurId);

    // Verification des identifiants

    assert.ok(lecteurId, "Lecteur cible absent");

    for (const attendu of [
        ...lecturesCommunes,
        ...lecteursSimilaires,
        ...themesFavoris
    ]) {
        assert.ok(
            attendu.id,
            `Identifiant absent : ${attendu.nom}`
        );
    }

    // Verification de la synchronisation

    const sync = await request("/sync/status");

    assert.equal(sync.status, 200);

    assert.equal(
        sync.body.data.status,
        "healthy",
        "Synchronisation non terminee"
    );

    console.log("\n=== ALGORITHMES ===\n");

    // TEST 1

    await test("Lectures communes : scores", async () => {
        const res = await request(
            `${base}/lectures-communes`
        );

        assert.equal(res.status, 200);
        assert.equal(res.body.success, true);
        assert.equal(res.body.data.stale, false);

        verifierScores(
            res.body.data,
            lecturesCommunes
        );
    });

    // TEST 2

    await test("Lecteurs similaires : scores", async () => {
        const res = await request(
            `${base}/lecteurs-similaires`
        );

        assert.equal(res.status, 200);
        assert.equal(res.body.success, true);
        assert.equal(res.body.data.stale, false);

        verifierScores(
            res.body.data,
            lecteursSimilaires
        );
    });

    // TEST 3

    await test("Themes favoris : scores", async () => {
        const res = await request(
            `${base}/themes-favoris`
        );

        assert.equal(res.status, 200);
        assert.equal(res.body.success, true);
        assert.equal(res.body.data.stale, false);

        verifierScores(
            res.body.data,
            themesFavoris
        );
    });

    // TEST 4

    await test("Endpoint global", async () => {
        const res = await request(base);

        assert.equal(res.status, 200);
        assert.equal(res.body.success, true);
        assert.equal(res.body.data.available, true);
        assert.equal(res.body.data.stale, false);

        const recommandations =
            res.body.data.recommandations;

        verifierScores(
            recommandations.lecturesCommunes,
            lecturesCommunes
        );

        verifierScores(
            recommandations.lecteursSimilaires,
            lecteursSimilaires
        );

        verifierScores(
            recommandations.themesFavoris,
            themesFavoris
        );
    });

    // TEST 5

    await test("Exclusion des livres deja lus", async () => {
        const res = await request(base);

        assert.equal(res.status, 200);

        const groupes = Object.values(
            res.body.data.recommandations
        );

        const dejaLus = new Set(
            seed.emprunts
                .filter(
                    emprunt =>
                        emprunt.lecteur === "Houdayfa" &&
                        emprunt.statut === "retourne"
                )
                .map(
                    emprunt => livres[emprunt.livre]
                )
        );

        assert.equal(dejaLus.size, 2);

        for (const groupe of groupes) {
            for (const livre of groupe.data) {
                assert.ok(
                    !dejaLus.has(livre.livreId),
                    "Livre deja lu recommande"
                );
            }
        }
    });

    // TEST 6

    await test("Exclusion de Cisco des lecteurs similaires", async () => {
        const res = await request(
            `${base}/lecteurs-similaires`
        );

        assert.equal(res.status, 200);

        assert.equal(
            res.body.data.data.some(
                livre =>
                    livre.livreId === livres.Cisco
            ),
            false
        );
    });

    console.log("\n=== VALIDATION API ===\n");

    // TEST 7

    await test("Limitation des resultats", async () => {
        const res = await request(
            `${base}/lectures-communes?limit=2`
        );

        assert.equal(res.status, 200);
        assert.equal(res.body.data.total, 2);
        assert.equal(res.body.data.data.length, 2);

        assert.ok(
            res.body.data.data.every(
                livre => livre.score === 2
            )
        );
    });

    // TEST 8

    await test("Identifiant invalide : HTTP 400", async () => {
        const res = await request(
            "/recommandations/abc"
        );

        assert.equal(res.status, 400);
    });

    // TEST 9

    await test("Lecteur inexistant : HTTP 404", async () => {
        const res = await request(
            "/recommandations/000000000000000000000000"
        );

        assert.equal(res.status, 404);
    });

    // TEST 10

    await test("Limite zero : HTTP 400", async () => {
        const res = await request(
            `${base}?limit=0`
        );

        assert.equal(res.status, 400);
    });

    // TEST 11

    await test("Limite excessive : HTTP 400", async () => {
        const res = await request(
            `${base}?limit=51`
        );

        assert.equal(res.status, 400);
    });

    // TEST 12

    await test("Limite non numerique : HTTP 400", async () => {
        const res = await request(
            `${base}?limit=abc`
        );

        assert.equal(res.status, 400);
    });

    // ========================================
    // BILAN
    // ========================================

    const total =
        testsReussis + testsEchoues;

    console.log("\n==============================");
    console.log(" RESULTATS DES TESTS");
    console.log("==============================");

    console.log("Total :", total);
    console.log("Reussis :", testsReussis);
    console.log("Echoues :", testsEchoues);

    if (testsEchoues === 0) {
        console.log(
            "\nTous les tests sont valides."
        );
    } else {
        console.log(
            "\nDes corrections sont necessaires."
        );

        process.exitCode = 1;
    }
}

main().catch(error => {
    console.error("[ERREUR FATALE]", error.message);

    process.exitCode = 1;
});
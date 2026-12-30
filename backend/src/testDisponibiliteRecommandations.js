import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const API = "http://127.0.0.1:5001/api";

const fichier =
    process.argv[2] || "seed-REC-cb9aef14.json";

const seed = JSON.parse(
    readFileSync(fichier, "utf8")
);

const lecteurCible = seed.lecteurs.Houdayfa;
const lecteurEmprunteur = seed.lecteurs.Yassine;
const livreId = seed.livres.JavaScript;

let empruntId = null;
let testsReussis = 0;
let testsEchoues = 0;

// ========================================
// REQUETES HTTP
// ========================================

async function request(
    endpoint,
    method = "GET",
    body = null
) {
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

    const response = await fetch(
        `${API}${endpoint}`,
        options
    );

    const resultat = await response.json();

    if (!response.ok || !resultat.success) {
        throw new Error(
            `${method} ${endpoint} : ` +
            `${response.status} - ` +
            `${resultat.message || "Erreur API"}`
        );
    }

    return resultat.data;
}

// ========================================
// EXECUTION DES TESTS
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
// SYNCHRONISATION
// ========================================

async function attendreSynchronisation() {
    for (let i = 0; i < 60; i++) {
        const status = await request(
            "/sync/status"
        );

        if (
            status.status === "healthy" &&
            status.synchronization.pending === 0 &&
            status.synchronization.error === 0
        ) {
            return;
        }

        console.log(
            "[SYNC] En attente..."
        );

        await new Promise(
            resolve => setTimeout(resolve, 5000)
        );
    }

    throw new Error(
        "Synchronisation non terminee"
    );
}

// ========================================
// VERIFICATION DU LIVRE
// ========================================

async function verifierDisponibilite(attendue) {
    const livre = await request(
        `/livres/${livreId}`
    );

    assert.equal(
        livre.disponible,
        attendue,
        "Disponibilite MongoDB incorrecte"
    );
}

// ========================================
// VERIFICATION DES RECOMMANDATIONS
// ========================================

async function verifierRecommandations(
    presenceAttendue
) {
    const resultat = await request(
        `/recommandations/${lecteurCible}`
    );

    assert.equal(
        resultat.available,
        true,
        "Recommandations indisponibles"
    );

    const groupes = [
        "lecturesCommunes",
        "lecteursSimilaires",
        "themesFavoris"
    ];

    for (const groupe of groupes) {
        const recommandations =
            resultat.recommandations[groupe];

        assert.equal(
            recommandations.available,
            true
        );

        const present =
            recommandations.data.some(
                livre => livre.livreId === livreId
            );

        assert.equal(
            present,
            presenceAttendue,
            `Presence incorrecte dans ${groupe}`
        );

        console.log(
            `    ${groupe} : ` +
            `${present ? "Present" : "Absent"}`
        );
    }
}

// ========================================
// PROGRAMME PRINCIPAL
// ========================================

async function main() {
    console.log("==============================");
    console.log(" TESTS DE DISPONIBILITE");
    console.log("==============================");

    console.log("Lecteur cible :", lecteurCible);
    console.log("Emprunteur :", lecteurEmprunteur);
    console.log("Livre :", livreId);

    assert.ok(lecteurCible);
    assert.ok(lecteurEmprunteur);
    assert.ok(livreId);

    await attendreSynchronisation();

    try {
        // TEST 1

        await test(
            "Livre initialement disponible",
            async () => {
                await verifierDisponibilite(true);
            }
        );

        // TEST 2

        await test(
            "Livre initialement recommande",
            async () => {
                await verifierRecommandations(true);
            }
        );

        if (testsEchoues > 0) {
            throw new Error(
                "Conditions initiales non respectees"
            );
        }

        // TEST 3

        await test(
            "Creation de l'emprunt",
            async () => {
                const emprunt = await request(
                    "/emprunts",
                    "POST",
                    {
                        lecteurId: lecteurEmprunteur,
                        livreId,
                        dateRetourPrevue:
                            new Date(
                                Date.now() +
                                7 * 24 * 60 * 60 * 1000
                            ).toISOString()
                    }
                );

                empruntId = emprunt._id;

                assert.ok(empruntId);

                assert.equal(
                    emprunt.statut,
                    "en_cours"
                );

                console.log(
                    "    Emprunt :", empruntId
                );
            }
        );

        if (!empruntId) {
            throw new Error(
                "Impossible de poursuivre sans emprunt"
            );
        }

        // TEST 4

        await test(
            "Livre indisponible dans MongoDB",
            async () => {
                await verifierDisponibilite(false);
            }
        );

        // TEST 5

        await test(
            "Exclusion immediate des recommandations",
            async () => {
                await verifierRecommandations(false);
            }
        );

        await attendreSynchronisation();

        // TEST 6

        await test(
            "Exclusion apres synchronisation",
            async () => {
                await verifierRecommandations(false);
            }
        );

        // TEST 7

        await test(
            "Annulation de l'emprunt",
            async () => {
                const emprunt = await request(
                    `/emprunts/${empruntId}/annuler`,
                    "PATCH"
                );

                assert.equal(
                    emprunt.statut,
                    "annule"
                );
            }
        );

        // TEST 8

        await test(
            "Livre de nouveau disponible",
            async () => {
                await verifierDisponibilite(true);
            }
        );

        await attendreSynchronisation();

        // TEST 9

        await test(
            "Retour dans les recommandations",
            async () => {
                await verifierRecommandations(true);
            }
        );

        // TEST 10

        await test(
            "Suppression de l'emprunt annule",
            async () => {
                await request(
                    `/emprunts/${empruntId}`,
                    "DELETE"
                );

                empruntId = null;
            }
        );

    } finally {
        // Nettoyage en cas d'erreur

        if (empruntId) {
            console.log(
                "\n[NETTOYAGE] Emprunt temporaire"
            );

            try {
                const emprunt = await request(
                    `/emprunts/${empruntId}`
                );

                if (emprunt.statut === "en_cours") {
                    await request(
                        `/emprunts/${empruntId}/annuler`,
                        "PATCH"
                    );
                }

                if (emprunt.statut !== "retourne") {
                    await request(
                        `/emprunts/${empruntId}`,
                        "DELETE"
                    );

                    empruntId = null;
                }

            } catch (error) {
                console.error(
                    "[NETTOYAGE ERROR]",
                    error.message
                );

                console.error(
                    "Emprunt a verifier :",
                    empruntId
                );

                process.exitCode = 1;
            }
        }
    }

    await attendreSynchronisation();

    console.log("\n==============================");
    console.log(" RESULTATS DES TESTS");
    console.log("==============================");

    console.log(
        "Total :",
        testsReussis + testsEchoues
    );

    console.log("Reussis :", testsReussis);
    console.log("Echoues :", testsEchoues);

    if (testsEchoues === 0) {
        console.log(
            "\nTous les tests sont valides."
        );
    } else {
        process.exitCode = 1;
    }
}

main().catch(error => {
    console.error(
        "[ERREUR FATALE]",
        error.message
    );

    process.exitCode = 1;
});
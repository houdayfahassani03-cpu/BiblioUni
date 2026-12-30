import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import {
    connectNeo4j,
    getNeo4jSession,
    closeNeo4j
} from "./config/neo4j.js";

import {
    executeVersionedTransaction
} from "./services/graphTransactionService.js";

import {
    upsertLecteur
} from "./services/graphService.js";

const id = `test-transaction-${randomUUID()}`;

const event = {
    typeEntite: "lecteur",
    entiteId: id,
    version: 1
};

const lecteur = {
    _id: id,
    nom: "Lecteur Transaction"
};

const lireEtat = async (session) => {

    const result = await session.run(
        `
        OPTIONAL MATCH (l:Lecteur {id: $id})

        OPTIONAL MATCH (s:SyncState {
            typeEntite: "lecteur",
            entiteId: $id
        })

        RETURN l.nom AS nom,
               s.version AS version
        `,
        { id }
    );

    const record = result.records[0];

    return {
        nom: record.get("nom"),
        version: record.get("version")?.toNumber() ?? null
    };
};

const test = async () => {

    let session;

    try {

        await connectNeo4j();

        session = getNeo4jSession();

        // TEST 1 : Transaction reussie

        const result1 =
            await executeVersionedTransaction(
                event,
                async (tx) => {

                    await upsertLecteur(lecteur, tx);
                }
            );

        assert.equal(result1.applied, true);

        let etat = await lireEtat(session);

        assert.equal(etat.nom, lecteur.nom);
        assert.equal(etat.version, 1);

        console.log("TEST 1 : COMMIT OK");

        // TEST 2 : Rejouer la meme version

        const result2 =
            await executeVersionedTransaction(
                event,
                async () => {

                    throw new Error(
                        "Cette operation ne doit pas etre executee"
                    );
                }
            );

        assert.equal(result2.skipped, true);

        console.log("TEST 2 : Idempotence OK");

        // TEST 3 : Appliquer la version 2

        await executeVersionedTransaction(
            {
                ...event,
                version: 2
            },
            async (tx) => {

                await upsertLecteur(
                    {
                        ...lecteur,
                        nom: "Lecteur Version 2"
                    },
                    tx
                );
            }
        );

        etat = await lireEtat(session);

        assert.equal(etat.nom, "Lecteur Version 2");
        assert.equal(etat.version, 2);

        console.log("TEST 3 : Version 2 OK");

        // TEST 4 : Ancienne version

        const result4 =
            await executeVersionedTransaction(
                event,
                async () => {

                    throw new Error(
                        "Ancienne version executee"
                    );
                }
            );

        assert.equal(result4.skipped, true);

        etat = await lireEtat(session);

        assert.equal(etat.nom, "Lecteur Version 2");
        assert.equal(etat.version, 2);

        console.log("TEST 4 : Ancienne version ignoree");

        // TEST 5 : Provoquer un rollback

        await assert.rejects(

            executeVersionedTransaction(
                {
                    ...event,
                    version: 3
                },
                async (tx) => {

                    await upsertLecteur(
                        {
                            ...lecteur,
                            nom: "Modification invalide"
                        },
                        tx
                    );

                    throw new Error(
                        "Erreur volontaire"
                    );
                }
            ),

            /Erreur volontaire/
        );

        etat = await lireEtat(session);

        assert.equal(etat.nom, "Lecteur Version 2");
        assert.equal(etat.version, 2);

        console.log("TEST 5 : ROLLBACK OK");

        // TEST 6 : Reprise apres erreur

        await executeVersionedTransaction(
            {
                ...event,
                version: 3
            },
            async (tx) => {

                await upsertLecteur(
                    {
                        ...lecteur,
                        nom: "Lecteur Version 3"
                    },
                    tx
                );
            }
        );

        etat = await lireEtat(session);

        assert.equal(etat.nom, "Lecteur Version 3");
        assert.equal(etat.version, 3);

        console.log("TEST 6 : Reprise apres erreur OK");

        console.log("==============================");
        console.log("TOUS LES TESTS TRANSACTION OK");
        console.log("==============================");

    } catch (error) {

        console.error(
            "ECHEC DU TEST :",
            error.message
        );

        process.exitCode = 1;

    } finally {

        try {

            if (session) {

                await session.run(
                    `
                    MATCH (l:Lecteur {id: $id})
                    DETACH DELETE l
                    `,
                    { id }
                );

                await session.run(
                    `
                    MATCH (s:SyncState {
                        typeEntite: "lecteur",
                        entiteId: $id
                    })
                    DELETE s
                    `,
                    { id }
                );
            }

        } catch (error) {

            console.error(
                "Erreur nettoyage :",
                error.message
            );

            process.exitCode = 1;

        } finally {

            try {

                if (session) {
                    await session.close();
                }

            } finally {

                await closeNeo4j();
            }
        }
    }
};

test();
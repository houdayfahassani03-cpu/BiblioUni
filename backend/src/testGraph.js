import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import {
    connectNeo4j,
    getNeo4jSession,
    closeNeo4j
} from "./config/neo4j.js";

import {
    upsertLecteur,
    upsertLivre,
    upsertTheme,
    deleteLecteur,
    deleteLivre,
    deleteTheme,
    syncLivreThemes,
    syncLecture,
    syncAppreciation
} from "./services/graphService.js";

// Identifiants reserves aux tests

const prefix = `test-${randomUUID()}`;

const lecteur = {
    _id: `${prefix}-lecteur`,
    nom: "Lecteur Test"
};

const livre = {
    _id: `${prefix}-livre`,
    titre: "Livre Test",
    disponible: true
};

const theme1 = {
    _id: `${prefix}-theme1`,
    nom: "Informatique"
};

const theme2 = {
    _id: `${prefix}-theme2`,
    nom: "Programmation"
};

const ids = [
    lecteur._id,
    livre._id,
    theme1._id,
    theme2._id
];

// ========================================
// VERIFICATION DU GRAPHE
// ========================================

const countNodes = async (session) => {

    const result = await session.run(
        `
        MATCH (n)
        WHERE n.id IN $ids
        RETURN count(n) AS total
        `,
        { ids }
    );

    return result.records[0]
        .get("total")
        .toNumber();
};

const countRelations = async (session, type) => {

    const result = await session.run(
        `
        MATCH (a)-[r]->(b)
        WHERE a.id IN $ids
          AND b.id IN $ids
          AND type(r) = $type
        RETURN count(r) AS total
        `,
        { ids, type }
    );

    return result.records[0]
        .get("total")
        .toNumber();
};

// ========================================
// TEST PRINCIPAL
// ========================================

const testGraph = async () => {

    let session;

    try {

        await connectNeo4j();

        session = getNeo4jSession();

        // TEST 1 : Creation des noeuds

        await upsertLecteur(lecteur);
        await upsertTheme(theme1);
        await upsertTheme(theme2);
        await upsertLivre(livre);

        assert.equal(
            await countNodes(session),
            4
        );

        console.log("TEST 1 : Creation des noeuds OK");

        // TEST 2 : Relations TRAITE_DE

        await syncLivreThemes(
            livre._id,
            [theme1._id, theme2._id]
        );

        assert.equal(
            await countRelations(session, "TRAITE_DE"),
            2
        );

        console.log("TEST 2 : TRAITE_DE OK");

        // TEST 3 : Relation A_LU

        const dateLecture = new Date();

        await syncLecture(
            lecteur._id,
            livre._id,
            2,
            dateLecture
        );

        assert.equal(
            await countRelations(session, "A_LU"),
            1
        );

        console.log("TEST 3 : A_LU OK");

        // TEST 4 : Relation AIME

        await syncAppreciation(
            lecteur._id,
            livre._id,
            true
        );

        assert.equal(
            await countRelations(session, "AIME"),
            1
        );

        console.log("TEST 4 : AIME OK");

        // TEST 5 : Idempotence

        await upsertLecteur(lecteur);
        await upsertLivre(livre);
        await upsertTheme(theme1);
        await upsertTheme(theme2);

        await syncLivreThemes(
            livre._id,
            [theme1._id, theme2._id]
        );

        await syncLecture(
            lecteur._id,
            livre._id,
            2,
            dateLecture
        );

        await syncAppreciation(
            lecteur._id,
            livre._id,
            true
        );

        assert.equal(await countNodes(session), 4);

        assert.equal(
            await countRelations(session, "TRAITE_DE"),
            2
        );

        assert.equal(
            await countRelations(session, "A_LU"),
            1
        );

        assert.equal(
            await countRelations(session, "AIME"),
            1
        );

        console.log("TEST 5 : Aucun doublon");

        // TEST 6 : Proprietes A_LU

        const lectureResult = await session.run(
            `
            MATCH (l:Lecteur {id: $lecteurId})
                  -[r:A_LU]->
                  (b:Livre {id: $livreId})
            RETURN r.nombreLectures AS nombre,
                   r.dateDerniereLecture AS date
            `,
            {
                lecteurId: lecteur._id,
                livreId: livre._id
            }
        );

        const nombre = lectureResult.records[0]
            .get("nombre");

        assert.equal(
            typeof nombre === "number"
                ? nombre
                : nombre.toNumber(),
            2
        );

        assert.equal(
            Date.parse(
                lectureResult.records[0]
                    .get("date")
                    .toString()
            ),
            dateLecture.getTime()
        );

        console.log("TEST 6 : Proprietes A_LU OK");

        // TEST 7 : Modification des themes

        await syncLivreThemes(
            livre._id,
            [theme1._id]
        );

        assert.equal(
            await countRelations(session, "TRAITE_DE"),
            1
        );

        console.log("TEST 7 : Modification themes OK");

        // TEST 8 : Suppression du Like

        await syncAppreciation(
            lecteur._id,
            livre._id,
            false
        );

        assert.equal(
            await countRelations(session, "AIME"),
            0
        );

        console.log("TEST 8 : Suppression AIME OK");

        // TEST 9 : Suppression de A_LU

        await syncLecture(
            lecteur._id,
            livre._id,
            0,
            null
        );

        assert.equal(
            await countRelations(session, "A_LU"),
            0
        );

        console.log("TEST 9 : Suppression A_LU OK");

        // TEST 10 : Suppression des noeuds

        await deleteLecteur(lecteur._id);
        await deleteLivre(livre._id);
        await deleteTheme(theme1._id);
        await deleteTheme(theme2._id);

        assert.equal(await countNodes(session), 0);

        console.log("TEST 10 : Suppression noeuds OK");

        console.log("==============================");
        console.log("TOUS LES TESTS GRAPH SONT OK");
        console.log("==============================");

    } catch (error) {

        console.error("ECHEC DU TEST :", error.message);

        process.exitCode = 1;

    } finally {

        try {

            if (session) {

                // Nettoyage meme en cas d'erreur

                await session.run(
                    `
                    MATCH (n)
                    WHERE n.id IN $ids
                    DETACH DELETE n
                    `,
                    { ids }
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

testGraph();
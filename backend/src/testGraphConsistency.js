import "dotenv/config";
import mongoose from "mongoose";
import assert from "node:assert/strict";

import Lecteur from "./models/Lecteur.js";
import Livre from "./models/Livre.js";
import Theme from "./models/Theme.js";
import Emprunt from "./models/Emprunt.js";
import Appreciation from "./models/Appreciation.js";
import Sync from "./models/Sync.js";

import {
    connectNeo4j,
    getNeo4jSession,
    closeNeo4j
} from "./config/neo4j.js";

// ========================================
// NORMALISATION DES DONNEES
// ========================================

const normalize = (rows) => {

    return rows
        .map(row => JSON.stringify(row))
        .sort();
};

// ========================================
// VERIFICATION
// ========================================

const comparer = (label, mongo, neo) => {

    assert.deepEqual(
        normalize(neo),
        normalize(mongo),
        `Incoherence detectee : ${label}`
    );

    console.log(
        `[OK] ${label} : ${mongo.length}`
    );
};

// ========================================
// TEST PRINCIPAL
// ========================================

const test = async () => {

    let session;

    try {

        await mongoose.connect(
            process.env.MONGODB_URI
        );

        await connectNeo4j();

        session = getNeo4jSession();

        console.log("==============================");
        console.log("VERIFICATION DE COHERENCE");
        console.log("==============================");

        // TEST 1 : Evenements en attente

        const pending = await Sync.countDocuments({
            etat: {
                $in: ["pending", "error"]
            }
        });

        assert.equal(pending, 0);

        console.log("[OK] Aucun evenement en attente");

        // TEST 2 : Lecteurs

        const lecteurs = await Lecteur.find().lean();

        const mongoLecteurs = lecteurs.map(l => ({
            id: l._id.toString(),
            nom: l.nom
        }));

        const neoLecteurs = await session.run(`
            MATCH (l:Lecteur)
            RETURN l.id AS id,
                   l.nom AS nom
        `);

        comparer(
            "Lecteurs",
            mongoLecteurs,
            neoLecteurs.records.map(r => ({
                id: r.get("id"),
                nom: r.get("nom")
            }))
        );

        // TEST 3 : Livres

        const livres = await Livre.find().lean();

        const mongoLivres = livres.map(l => ({
            id: l._id.toString(),
            titre: l.titre,
            disponible: l.disponible
        }));

        const neoLivres = await session.run(`
            MATCH (l:Livre)
            RETURN l.id AS id,
                   l.titre AS titre,
                   l.disponible AS disponible
        `);

        comparer(
            "Livres",
            mongoLivres,
            neoLivres.records.map(r => ({
                id: r.get("id"),
                titre: r.get("titre"),
                disponible: r.get("disponible")
            }))
        );

        // TEST 4 : Themes

        const themes = await Theme.find().lean();

        const neoThemes = await session.run(`
            MATCH (t:Theme)
            RETURN t.id AS id,
                   t.nom AS nom
        `);

        comparer(
            "Themes",
            themes.map(t => ({
                id: t._id.toString(),
                nom: t.nom
            })),
            neoThemes.records.map(r => ({
                id: r.get("id"),
                nom: r.get("nom")
            }))
        );

        // TEST 5 : TRAITE_DE

        const mongoThemesRelations =
            livres.flatMap(l =>
                (l.themeIds || []).map(t => ({
                    livreId: l._id.toString(),
                    themeId: t.toString()
                }))
            );

        const neoThemesRelations = await session.run(`
            MATCH (l:Livre)-[:TRAITE_DE]->(t:Theme)
            RETURN l.id AS livreId,
                   t.id AS themeId
        `);

        comparer(
            "TRAITE_DE",
            mongoThemesRelations,
            neoThemesRelations.records.map(r => ({
                livreId: r.get("livreId"),
                themeId: r.get("themeId")
            }))
        );

        // TEST 6 : AIME

        const appreciations =
            await Appreciation.find().lean();

        const neoAppreciations = await session.run(`
            MATCH (l:Lecteur)-[:AIME]->(b:Livre)
            RETURN l.id AS lecteurId,
                   b.id AS livreId
        `);

        comparer(
            "AIME",
            appreciations.map(a => ({
                lecteurId: a.lecteurId.toString(),
                livreId: a.livreId.toString()
            })),
            neoAppreciations.records.map(r => ({
                lecteurId: r.get("lecteurId"),
                livreId: r.get("livreId")
            }))
        );

        // TEST 7 : A_LU

        const lectures = await Emprunt.aggregate([
            {
                $match: {
                    statut: "retourne"
                }
            },
            {
                $group: {
                    _id: {
                        lecteurId: "$lecteurId",
                        livreId: "$livreId"
                    },
                    nombreLectures: {
                        $sum: 1
                    },
                    dateDerniereLecture: {
                        $max: "$dateRetourEffective"
                    }
                }
            }
        ]);

        const neoLectures = await session.run(`
            MATCH (l:Lecteur)-[r:A_LU]->(b:Livre)
            RETURN l.id AS lecteurId,
                   b.id AS livreId,
                   r.nombreLectures AS nombreLectures,
                   r.dateDerniereLecture AS date
        `);

        comparer(
            "A_LU",
            lectures.map(l => ({
                lecteurId: l._id.lecteurId.toString(),
                livreId: l._id.livreId.toString(),
                nombreLectures: l.nombreLectures,
                date: new Date(
                    l.dateDerniereLecture
                ).toISOString()
            })),
            neoLectures.records.map(r => ({
                lecteurId: r.get("lecteurId"),
                livreId: r.get("livreId"),
                nombreLectures:
                    r.get("nombreLectures").toNumber(),
                date: new Date(
                    r.get("date").toString()
                ).toISOString()
            }))
        );

        // TEST 8 : Versions

        const versions = await Sync.aggregate([
            {
                $match: {
                    etat: "synced"
                }
            },
            {
                $group: {
                    _id: {
                        typeEntite: "$typeEntite",
                        entiteId: "$entiteId"
                    },
                    version: {
                        $max: "$version"
                    }
                }
            }
        ]);

        const neoVersions = await session.run(`
            MATCH (s:SyncState)
            RETURN s.typeEntite AS typeEntite,
                   s.entiteId AS entiteId,
                   s.version AS version
        `);

        comparer(
            "Versions SyncState",
            versions.map(v => ({
                typeEntite: v._id.typeEntite,
                entiteId: v._id.entiteId.toString(),
                version: v.version
            })),
            neoVersions.records.map(r => ({
                typeEntite: r.get("typeEntite"),
                entiteId: r.get("entiteId"),
                version: r.get("version").toNumber()
            }))
        );

        console.log("==============================");
        console.log("COHERENCE MONGODB - NEO4J OK");
        console.log("==============================");

    } catch (error) {

        console.error(
            "ECHEC :", error.message
        );

        process.exitCode = 1;

    } finally {

        try {

            if (session) {
                await session.close();
            }

        } finally {

            try {

                await closeNeo4j();

            } finally {

                await mongoose.disconnect();
            }
        }
    }
};

test();
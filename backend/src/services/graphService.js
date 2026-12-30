import neo4j from "neo4j-driver";

import {
    getNeo4jSession
} from "../config/neo4j.js";

// ========================================
// GESTION DES TRANSACTIONS
// ========================================

const withTransaction = async (operation, tx = null) => {

    // Utiliser une transaction existante

    if (tx) {
        return operation(tx);
    }

    // Sinon creer une nouvelle transaction

    const session = getNeo4jSession();

    try {

        return await session.executeWrite(operation);

    } finally {

        await session.close();

    }
};

const executeWrite = async (
    query,
    parameters = {},
    tx = null
) => {

    return withTransaction(
        transaction => transaction.run(
            query,
            parameters
        ),
        tx
    );
};

// ========================================
// LECTEURS
// ========================================

export const upsertLecteur = async (
    lecteur,
    tx = null
) => {

    return executeWrite(
        `
        MERGE (l:Lecteur {id: $id})
        SET l.nom = $nom
        RETURN l
        `,
        {
            id: lecteur._id.toString(),
            nom: lecteur.nom
        },
        tx
    );
};

export const deleteLecteur = async (
    id,
    tx = null
) => {

    return executeWrite(
        `
        MATCH (l:Lecteur {id: $id})
        DETACH DELETE l
        `,
        { id: id.toString() },
        tx
    );
};

// ========================================
// THEMES
// ========================================

export const upsertTheme = async (
    theme,
    tx = null
) => {

    return executeWrite(
        `
        MERGE (t:Theme {id: $id})
        SET t.nom = $nom
        RETURN t
        `,
        {
            id: theme._id.toString(),
            nom: theme.nom
        },
        tx
    );
};

export const deleteTheme = async (
    id,
    tx = null
) => {

    return executeWrite(
        `
        MATCH (t:Theme {id: $id})
        DETACH DELETE t
        `,
        { id: id.toString() },
        tx
    );
};

// ========================================
// LIVRES
// ========================================

export const upsertLivre = async (
    livre,
    tx = null
) => {

    return executeWrite(
        `
        MERGE (l:Livre {id: $id})

        SET l.titre = $titre,
            l.disponible = $disponible

        RETURN l
        `,
        {
            id: livre._id.toString(),
            titre: livre.titre,
            disponible: livre.disponible
        },
        tx
    );
};

export const deleteLivre = async (
    id,
    tx = null
) => {

    return executeWrite(
        `
        MATCH (l:Livre {id: $id})
        DETACH DELETE l
        `,
        { id: id.toString() },
        tx
    );
};

// ========================================
// RELATION TRAITE_DE
// ========================================

export const syncLivreThemes = async (
    livreId,
    themeIds,
    tx = null
) => {

    return withTransaction(async transaction => {

        const id = livreId.toString();

        const ids = [...new Set(
            themeIds.map(t => t.toString())
        )];

        const livreResult = await transaction.run(
            `
            MATCH (l:Livre {id: $id})
            RETURN l
            `,
            { id }
        );

        if (livreResult.records.length !== 1) {

            throw new Error(
                "Livre absent dans Neo4j"
            );
        }

        const themeResult = await transaction.run(
            `
            MATCH (t:Theme)
            WHERE t.id IN $themeIds
            RETURN t.id AS id
            `,
            { themeIds: ids }
        );

        if (themeResult.records.length !== ids.length) {

            throw new Error(
                "Un ou plusieurs themes sont absents"
            );
        }

        // Supprimer les anciennes relations

        await transaction.run(
            `
            MATCH (l:Livre {id: $id})
                  -[r:TRAITE_DE]->(t:Theme)

            WHERE NOT (t.id IN $themeIds)

            DELETE r
            `,
            {
                id,
                themeIds: ids
            }
        );

        // Creer les nouvelles relations

        await transaction.run(
            `
            MATCH (l:Livre {id: $id})

            UNWIND $themeIds AS themeId

            MATCH (t:Theme {id: themeId})

            MERGE (l)-[:TRAITE_DE]->(t)
            `,
            {
                id,
                themeIds: ids
            }
        );

    }, tx);
};

// ========================================
// RELATION A_LU
// ========================================

export const syncLecture = async (
    lecteurId,
    livreId,
    nombreLectures,
    dateDerniereLecture,
    tx = null
) => {

    const parameters = {
        lecteurId: lecteurId.toString(),
        livreId: livreId.toString()
    };

    if (
        !Number.isSafeInteger(nombreLectures)
        || nombreLectures < 0
    ) {

        throw new Error(
            "Nombre de lectures invalide"
        );
    }

    if (nombreLectures === 0) {

        return executeWrite(
            `
            MATCH (l:Lecteur {id: $lecteurId})
                  -[r:A_LU]->
                  (b:Livre {id: $livreId})

            DELETE r
            `,
            parameters,
            tx
        );
    }

    if (!dateDerniereLecture) {

        throw new Error(
            "Date de derniere lecture obligatoire"
        );
    }

    return withTransaction(async transaction => {

        const result = await transaction.run(
            `
            MATCH (l:Lecteur {id: $lecteurId})
            MATCH (b:Livre {id: $livreId})

            MERGE (l)-[r:A_LU]->(b)

            SET r.nombreLectures = $nombreLectures,
                r.dateDerniereLecture =
                    datetime($dateDerniereLecture)

            RETURN r
            `,
            {
                ...parameters,

                nombreLectures:
                    neo4j.int(nombreLectures),

                dateDerniereLecture:
                    new Date(dateDerniereLecture)
                        .toISOString()
            }
        );

        if (result.records.length !== 1) {

            throw new Error(
                "Lecteur ou livre absent dans Neo4j"
            );
        }

        return result;

    }, tx);
};

// ========================================
// RELATION AIME
// ========================================

export const syncAppreciation = async (
    lecteurId,
    livreId,
    existe,
    tx = null
) => {

    const parameters = {
        lecteurId: lecteurId.toString(),
        livreId: livreId.toString()
    };

    if (!existe) {

        return executeWrite(
            `
            MATCH (l:Lecteur {id: $lecteurId})
                  -[r:AIME]->
                  (b:Livre {id: $livreId})

            DELETE r
            `,
            parameters,
            tx
        );
    }

    return withTransaction(async transaction => {

        const result = await transaction.run(
            `
            MATCH (l:Lecteur {id: $lecteurId})
            MATCH (b:Livre {id: $livreId})

            MERGE (l)-[r:AIME]->(b)

            RETURN r
            `,
            parameters
        );

        if (result.records.length !== 1) {

            throw new Error(
                "Lecteur ou livre absent dans Neo4j"
            );
        }

        return result;

    }, tx);
};

import {
    getNeo4jSession
} from "../config/neo4j.js";

// ========================================
// EXECUTION D'UNE REQUETE CYPHER
// ========================================

const executeRead = async (query, parameters = {}) => {

    const session = getNeo4jSession();

    try {

        const result = await session.executeRead(
            async (tx) => {

                return await tx.run(
                    query,
                    parameters
                );

            },
            {
                timeout: 15000
            }
        );

        return result.records.map(record => ({

            livreId: record.get("livreId"),

            score: record.get("score").toNumber()

        }));

    } finally {

        await session.close();

    }
};

// ========================================
// ALGORITHME 1 : LECTURES COMMUNES
// ========================================

export const getLecturesCommunes = async (lecteurId) => {

    const query = `

        MATCH (lecteur:Lecteur {id: $lecteurId})
              -[:A_LU]->(commun:Livre)
              <-[:A_LU]-(autre:Lecteur)

        WHERE autre <> lecteur

        MATCH (autre)-[:A_LU]->(candidat:Livre)

        WHERE NOT EXISTS {

            MATCH (lecteur)-[:A_LU]->(candidat)

        }

        RETURN
            candidat.id AS livreId,
            count(DISTINCT autre) AS score

        ORDER BY score DESC, livreId ASC

    `;

    return await executeRead(query, {
        lecteurId
    });
};

// ========================================
// ALGORITHME 2 : LECTEURS SIMILAIRES
// ========================================

export const getLecteursSimilaires = async (lecteurId) => {

    const query = `

        MATCH (lecteur:Lecteur {id: $lecteurId})
              -[:A_LU]->(commun:Livre)
              <-[:A_LU]-(autre:Lecteur)

        WHERE autre <> lecteur

        WITH
            lecteur,
            autre,
            count(DISTINCT commun) AS similarite

        WHERE similarite >= 2

        MATCH (autre)-[:A_LU]->(candidat:Livre)

        WHERE NOT EXISTS {

            MATCH (lecteur)-[:A_LU]->(candidat)

        }

        RETURN
            candidat.id AS livreId,
            count(DISTINCT autre) AS score

        ORDER BY score DESC, livreId ASC

    `;

    return await executeRead(query, {
        lecteurId
    });
};

// ========================================
// ALGORITHME 3 : THEMES FAVORIS
// ========================================

export const getThemesFavoris = async (lecteurId) => {

    const query = `

        MATCH (lecteur:Lecteur {id: $lecteurId})
              -[:AIME]->(livreAime:Livre)
              -[:TRAITE_DE]->(theme:Theme)

        WITH DISTINCT lecteur, theme

        MATCH (candidat:Livre)-[:TRAITE_DE]->(theme)

        WHERE NOT EXISTS {

            MATCH (lecteur)-[:A_LU]->(candidat)

        }

        AND NOT EXISTS {

            MATCH (lecteur)-[:AIME]->(candidat)

        }

        RETURN
            candidat.id AS livreId,
            count(DISTINCT theme) AS score

        ORDER BY score DESC, livreId ASC

    `;

    return await executeRead(query, {
        lecteurId
    });
};

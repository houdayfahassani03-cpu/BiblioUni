
import "dotenv/config";
import neo4j from "neo4j-driver";

import {
    getNeo4jSession
} from "../config/neo4j.js";

// ========================================
// CONFIGURATION
// ========================================

const readPositiveInteger = (value, fallback) => {
    const number = Number(value);

    return Number.isSafeInteger(number) && number > 0
        ? number
        : fallback;
};

const TRANSACTION_TIMEOUT = readPositiveInteger(
    process.env.NEO4J_TRANSACTION_TIMEOUT_MS,
    15000
);

// ========================================
// TRANSACTION VERSIONNEE
// ========================================

export const executeVersionedTransaction = async (
    event,
    operation
) => {

    const session = getNeo4jSession();

    const debut = Date.now();

    try {

        console.log(
            "[GRAPH TX] Debut",
            event.typeEntite,
            event.entiteId.toString(),
            `v${event.version}`
        );

        const resultat = await session.executeWrite(

            async (tx) => {

                const parameters = {
                    typeEntite: event.typeEntite,
                    entiteId: event.entiteId.toString(),
                    version: neo4j.int(event.version)
                };

                // Recuperer ou creer l'etat technique
                // et verrouiller sa version

                const result = await tx.run(
                    `
                    MERGE (s:SyncState {
                        typeEntite: $typeEntite,
                        entiteId: $entiteId
                    })

                    ON CREATE SET s.version = 0

                    SET s.version = s.version + 0

                    RETURN s.version AS version
                    `,
                    parameters
                );

                const versionActuelle =
                    result.records[0]
                        .get("version")
                        .toNumber();

                // Ignorer les versions deja appliquees

                if (versionActuelle >= event.version) {

                    console.log(
                        "[GRAPH TX] Version deja appliquee"
                    );

                    return {
                        applied: false,
                        skipped: true,
                        version: versionActuelle
                    };
                }

                console.log(
                    "[GRAPH TX] Operations metier"
                );

                // Operations dans la meme transaction

                await operation(tx);

                // Enregistrer la version appliquee

                await tx.run(
                    `
                    MATCH (s:SyncState {
                        typeEntite: $typeEntite,
                        entiteId: $entiteId
                    })

                    SET s.version = $version,
                        s.dateSynchronisation = datetime()
                    `,
                    parameters
                );

                return {
                    applied: true,
                    skipped: false,
                    version: event.version
                };
            },

            {
                timeout: TRANSACTION_TIMEOUT
            }
        );

        console.log(
            `[GRAPH TX] Confirmee en ${Date.now() - debut} ms`
        );

        return resultat;

    } catch (error) {

        console.error(
            "[GRAPH TX ERROR]",
            error.message
        );

        throw error;

    } finally {

        await session.close();
    }
};

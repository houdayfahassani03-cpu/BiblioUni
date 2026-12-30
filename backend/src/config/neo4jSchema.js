import { getNeo4jSession } from "./neo4j.js";

export const initializeNeo4jSchema = async () => {

    const session = getNeo4jSession();

    try {

        const constraints = [

            `
            CREATE CONSTRAINT lecteur_id_unique IF NOT EXISTS
            FOR (l:Lecteur)
            REQUIRE l.id IS UNIQUE
            `,

            `
            CREATE CONSTRAINT livre_id_unique IF NOT EXISTS
            FOR (l:Livre)
            REQUIRE l.id IS UNIQUE
            `,

            `
            CREATE CONSTRAINT theme_id_unique IF NOT EXISTS
            FOR (t:Theme)
            REQUIRE t.id IS UNIQUE
            `,

            `
            CREATE CONSTRAINT sync_state_unique IF NOT EXISTS
            FOR (s:SyncState)
            REQUIRE (s.typeEntite, s.entiteId) IS UNIQUE
            `

        ];

        for (const query of constraints) {

            await session.run(query);

        }

        console.log(
            "Contraintes Neo4j initialisees"
        );

    } finally {

        await session.close();

    }
};
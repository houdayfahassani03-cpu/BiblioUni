import {
    connectNeo4j,
    getNeo4jSession,
    closeNeo4j
} from "./config/neo4j.js";

const testNeo4j = async () => {

    let session;

    try {
        await connectNeo4j();

        session = getNeo4jSession();

        const result = await session.run(`
            RETURN "Connexion Node.js - Neo4j OK"
            AS message
        `);

        console.log(
            result.records[0].get("message")
        );

        const countResult = await session.run(`
            MATCH (n)
            RETURN count(n) AS total
        `);

        console.log(
            "Nombre de noeuds :",
            countResult.records[0].get("total").toNumber()
        );

        console.log("Test Neo4j termine avec succes");

    } catch (error) {

        console.error("Erreur :", error.message);
        process.exitCode = 1;

    } finally {

        if (session) {
            await session.close();
        }

        await closeNeo4j();
    }
};

testNeo4j();
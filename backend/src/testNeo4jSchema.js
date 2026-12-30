import {
    connectNeo4j,
    closeNeo4j
} from "./config/neo4j.js";

import {
    initializeNeo4jSchema
} from "./config/neo4jSchema.js";

const test = async () => {

    try {

        await connectNeo4j();

        await initializeNeo4jSchema();

        console.log("Schema Neo4j OK");

    } catch (error) {

        console.error("Erreur :", error.message);
        process.exitCode = 1;

    } finally {

        await closeNeo4j();

    }
};

test();

import "dotenv/config";
import neo4j from "neo4j-driver";

// ========================================
// CONFIGURATION
// ========================================

const readInteger = (value, fallback, minimum = 1) => {

    if (value === undefined || value.trim() === "") {
        return fallback;
    }

    const number = Number(value);

    return Number.isSafeInteger(number)
        && number >= minimum
        ? number
        : fallback;
};

const CONNECTION_TIMEOUT = readInteger(
    process.env.NEO4J_CONNECTION_TIMEOUT_MS,
    5000
);

const ACQUISITION_TIMEOUT = readInteger(
    process.env.NEO4J_ACQUISITION_TIMEOUT_MS,
    10000
);

const TRANSACTION_RETRY = readInteger(
    process.env.NEO4J_TRANSACTION_RETRY_MS,
    0,
    0
);

const POOL_SIZE = readInteger(
    process.env.NEO4J_POOL_SIZE,
    20
);

// ========================================
// DRIVER NEO4J
// ========================================

const driver = neo4j.driver(
    process.env.NEO4J_URI,

    neo4j.auth.basic(
        process.env.NEO4J_USER,
        process.env.NEO4J_PASSWORD
    ),

    {
        connectionTimeout: CONNECTION_TIMEOUT,

        connectionAcquisitionTimeout:
            ACQUISITION_TIMEOUT,

        maxTransactionRetryTime:
            TRANSACTION_RETRY,

        maxConnectionPoolSize:
            POOL_SIZE
    }
);

// ========================================
// CONNEXION
// ========================================

export const connectNeo4j = async () => {

    try {

        await driver.verifyConnectivity();

        console.log(
            "Neo4j connecte avec succes"
        );

        console.log(
            "URI :",
            process.env.NEO4J_URI
        );

        console.log(
            "Base :",
            process.env.NEO4J_DATABASE || "neo4j"
        );

        return true;

    } catch (error) {

        console.error(
            "Erreur Neo4j :",
            error.message
        );

        throw error;
    }
};

// ========================================
// SESSION
// ========================================

export const getNeo4jSession = () => {

    return driver.session({
        database:
            process.env.NEO4J_DATABASE || "neo4j"
    });
};

// ========================================
// FERMETURE
// ========================================

export const closeNeo4j = async () => {

    await driver.close();
};

// ========================================
// EXPORT
// ========================================

export default driver;

import dotenv from "dotenv";
import mongoose from "mongoose";
import connectMongoDB from "./config/mongodb.js";

import Lecteur from "./models/Lecteur.js";
import Theme from "./models/Theme.js";
import Livre from "./models/Livre.js";
import Emprunt from "./models/Emprunt.js";
import Appreciation from "./models/Appreciation.js";
import Sync from "./models/Sync.js";

dotenv.config();

const test = async () => {
    try {
        await connectMongoDB();

        const models = [
            Lecteur,
            Theme,
            Livre,
            Emprunt,
            Appreciation,
            Sync
        ];

        for (const model of models) {
            const count = await model.countDocuments();

            console.log(
                `${model.modelName} : OK (${count} documents)`
            );
        }

        console.log("Tous les modeles sont operationnels.");

    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

test();
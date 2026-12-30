
import mongoose from "mongoose";

const appreciationSchema = new mongoose.Schema(
    {
        lecteurId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Lecteur",
            required: true,
            immutable: true
        },

        livreId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Livre",
            required: true,
            immutable: true
        },

        dateCreation: {
            type: Date,
            default: Date.now,
            required: true
        }
    },
    {
        collection: "appreciations",
        versionKey: false
    }
);

// Interdire les appreciations en double
appreciationSchema.index(
    { lecteurId: 1, livreId: 1 },
    { unique: true }
);

export default mongoose.model(
    "Appreciation",
    appreciationSchema
);

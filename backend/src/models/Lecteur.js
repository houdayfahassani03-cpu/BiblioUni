
import mongoose from "mongoose";

const lecteurSchema = new mongoose.Schema(
    {
        nom: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            trim: true,
            lowercase: true
        },

        revisionReferences: {
            type: Number,
            default: 0,
            select: false
        }
    },
    {
        collection: "lecteurs",
        versionKey: false
    }
);

export default mongoose.model("Lecteur", lecteurSchema);


import mongoose from "mongoose";

const livreSchema = new mongoose.Schema(
    {
        titre: {
            type: String,
            required: true,
            trim: true,
            maxlength: 250
        },

        auteur: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        themeIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Theme"
            }
        ],

        disponible: {
            type: Boolean,
            default: true,
            required: true
        },

        revisionReferences: {
            type: Number,
            default: 0,
            select: false
        }
    },
    {
        collection: "livres",
        versionKey: false
    }
);

export default mongoose.model("Livre", livreSchema);

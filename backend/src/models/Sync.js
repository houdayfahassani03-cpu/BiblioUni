
import mongoose from "mongoose";

const syncSchema = new mongoose.Schema(
    {
        typeEntite: {
            type: String,
            enum: [
                "lecteur",
                "theme",
                "livre",
                "emprunt",
                "appreciation"
            ],
            required: true
        },

        entiteId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },

        operation: {
            type: String,
            enum: ["create", "update", "delete"],
            required: true
        },

        version: {
            type: Number,
            required: true,
            min: 1
        },

        etat: {
            type: String,
            enum: ["pending", "synced", "error"],
            default: "pending",
            required: true
        },

        dateModification: {
            type: Date,
            default: Date.now,
            required: true
        },

        payload: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },

        // Date de synchronisation reussie
        dateSynchronisation: {
            type: Date,
            default: null
        },

        // Nombre total de tentatives
        nombreTentatives: {
            type: Number,
            default: 0,
            min: 0
        },

        // Date de la derniere tentative
        derniereTentative: {
            type: Date,
            default: null
        },

        // Date de la prochaine tentative autorisee
        prochaineTentative: {
            type: Date,
            default: null
        },

        // Derniere erreur rencontree
        derniereErreur: {
            type: String,
            default: null
        }
    },
    {
        collection: "sync",
        versionKey: false
    }
);

// Unicite des versions
syncSchema.index(
    {
        typeEntite: 1,
        entiteId: 1,
        version: 1
    },
    {
        unique: true
    }
);

// Recherche des evenements par etat
syncSchema.index({
    etat: 1,
    dateModification: 1
});

// Recherche des evenements a retenter
syncSchema.index({
    etat: 1,
    prochaineTentative: 1,
    dateModification: 1
});

// Recherche de la derniere synchronisation
syncSchema.index({
    etat: 1,
    dateSynchronisation: -1
});

export default mongoose.model("Sync", syncSchema);

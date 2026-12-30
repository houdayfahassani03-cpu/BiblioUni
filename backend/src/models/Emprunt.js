
import mongoose from "mongoose";

const empruntSchema = new mongoose.Schema({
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

    dateEmprunt: {
        type: Date,
        default: Date.now,
        required: true,
        immutable: true
    },

    dateRetourPrevue: {
        type: Date,
        required: true,
        validate: {
            validator: function (value) {
                return value > this.dateEmprunt;
            },
            message: "La date de retour prevue doit etre posterieure a la date d'emprunt"
        }
    },

    dateRetourEffective: {
        type: Date,
        default: null
    },

    statut: {
        type: String,
        enum: ["en_cours", "retourne", "annule"],
        default: "en_cours",
        required: true
    }
}, {
    collection: "emprunts",
    versionKey: false,
    autoIndex: false,
    shardKey: { lecteurId: "hashed" },

    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Calcul automatique du retard
empruntSchema.virtual("enRetard").get(function () {
    return this.statut === "en_cours"
        && this.dateRetourPrevue < new Date();
});

// Calcul du nombre de jours de retard
empruntSchema.virtual("joursRetard").get(function () {
    if (!this.enRetard) {
        return 0;
    }

    const difference = Date.now()
        - this.dateRetourPrevue.getTime();

    return Math.ceil(
        difference / (1000 * 60 * 60 * 24)
    );
});

export default mongoose.model(
    "Emprunt",
    empruntSchema
);


import mongoose from "mongoose";

import Livre from "../models/Livre.js";
import Theme from "../models/Theme.js";
import Emprunt from "../models/Emprunt.js";
import Appreciation from "../models/Appreciation.js";

import AppError from "../utils/AppError.js";
import { enregistrerSync } from "./syncService.js";

// Verifier l'existence des themes
const verifierThemes = async (themeIds, session) => {
    const count = await Theme.countDocuments({
        _id: { $in: themeIds }
    }).session(session);

    if (count !== themeIds.length) {
        throw new AppError(
            "Un ou plusieurs themes sont introuvables",
            400
        );
    }
};

// Recuperer tous les livres
export const getAllLivres = async () => {
    return await Livre.find()
        .populate("themeIds", "nom")
        .sort({ titre: 1 });
};

// Recuperer un livre
export const getLivreById = async (id) => {
    const livre = await Livre.findById(id)
        .populate("themeIds", "nom");

    if (!livre) {
        throw new AppError("Livre introuvable", 404);
    }

    return livre;
};

// Ajouter un livre
export const createLivre = async (data) => {
    return await mongoose.connection.transaction(
        async (session) => {

            await verifierThemes(data.themeIds, session);

            const [livre] = await Livre.create(
                [{
                    ...data,
                    disponible: true
                }],
                { session }
            );

            await enregistrerSync(
                "livre",
                livre._id,
                "create",
                session
            );

            return livre;
        }
    );
};

// Modifier un livre
export const updateLivre = async (id, data) => {
    return await mongoose.connection.transaction(
        async (session) => {

            const livre = await Livre.findById(id)
                .session(session);

            if (!livre) {
                throw new AppError(
                    "Livre introuvable",
                    404
                );
            }

            await verifierThemes(data.themeIds, session);

            livre.titre = data.titre;
            livre.auteur = data.auteur;
            livre.themeIds = data.themeIds;

            await livre.save({ session });

            await enregistrerSync(
                "livre",
                livre._id,
                "update",
                session
            );

            return livre;
        }
    );
};

// Supprimer un livre
export const deleteLivre = async (id) => {
    return await mongoose.connection.transaction(
        async (session) => {

            const livre = await Livre.findById(id)
                .session(session);

            if (!livre) {
                throw new AppError(
                    "Livre introuvable",
                    404
                );
            }

            const emprunt = await Emprunt.exists({
                livreId: id
            }).session(session);

            if (emprunt) {
                throw new AppError(
                    "Suppression impossible : livre lie a un emprunt",
                    409
                );
            }

            const appreciation = await Appreciation.exists({
                livreId: id
            }).session(session);

            if (appreciation) {
                throw new AppError(
                    "Suppression impossible : livre lie a une appreciation",
                    409
                );
            }

            await Livre.deleteOne(
                { _id: id },
                { session }
            );

            await enregistrerSync(
                "livre",
                livre._id,
                "delete",
                session
            );

            return true;
        }
    );
};

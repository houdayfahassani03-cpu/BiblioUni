import mongoose from "mongoose";

import Lecteur from "../models/Lecteur.js";
import Emprunt from "../models/Emprunt.js";
import Appreciation from "../models/Appreciation.js";

import AppError from "../utils/AppError.js";
import { enregistrerSync } from "./syncService.js";

// Recuperer tous les lecteurs
export const getAllLecteurs = async () => {
    return await Lecteur.find().sort({ nom: 1 });
};

// Recuperer un lecteur
export const getLecteurById = async (id) => {
    const lecteur = await Lecteur.findById(id);

    if (!lecteur) {
        throw new AppError("Lecteur introuvable", 404);
    }

    return lecteur;
};

// Ajouter un lecteur
export const createLecteur = async (data) => {
    return await mongoose.connection.transaction(
        async (session) => {
            const [lecteur] = await Lecteur.create(
                [data],
                { session }
            );

            await enregistrerSync(
                "lecteur",
                lecteur._id,
                "create",
                session
            );

            return lecteur;
        }
    );
};

// Modifier un lecteur
export const updateLecteur = async (id, data) => {
    return await mongoose.connection.transaction(
        async (session) => {
            const lecteur = await Lecteur.findById(id)
                .session(session);

            if (!lecteur) {
                throw new AppError(
                    "Lecteur introuvable",
                    404
                );
            }

            lecteur.nom = data.nom;
            lecteur.email = data.email;

            await lecteur.save({ session });

            await enregistrerSync(
                "lecteur",
                lecteur._id,
                "update",
                session
            );

            return lecteur;
        }
    );
};

// Supprimer un lecteur
export const deleteLecteur = async (id) => {
    return await mongoose.connection.transaction(
        async (session) => {
            const lecteur = await Lecteur.findById(id)
                .session(session);

            if (!lecteur) {
                throw new AppError(
                    "Lecteur introuvable",
                    404
                );
            }

            const emprunt = await Emprunt.exists({
                lecteurId: id
            }).session(session);

            if (emprunt) {
                throw new AppError(
                    "Suppression impossible : lecteur lie a un emprunt",
                    409
                );
            }

            const appreciation = await Appreciation.exists({
                lecteurId: id
            }).session(session);

            if (appreciation) {
                throw new AppError(
                    "Suppression impossible : lecteur lie a une appreciation",
                    409
                );
            }

            await Lecteur.deleteOne({
                _id: id
            }, { session });

            await enregistrerSync(
                "lecteur",
                lecteur._id,
                "delete",
                session
            );

            return true;
        }
    );
};
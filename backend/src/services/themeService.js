
import mongoose from "mongoose";

import Theme from "../models/Theme.js";
import Livre from "../models/Livre.js";

import AppError from "../utils/AppError.js";
import { enregistrerSync } from "./syncService.js";

// Recuperer tous les themes
export const getAllThemes = async () => {
    return await Theme.find().sort({ nom: 1 });
};

// Recuperer un theme par son identifiant
export const getThemeById = async (id) => {
    const theme = await Theme.findById(id);

    if (!theme) {
        throw new AppError("Theme introuvable", 404);
    }

    return theme;
};

// Ajouter un theme
export const createTheme = async (data) => {
    return await mongoose.connection.transaction(
        async (session) => {
            const [theme] = await Theme.create(
                [data],
                { session }
            );

            await enregistrerSync(
                "theme",
                theme._id,
                "create",
                session
            );

            return theme;
        }
    );
};

// Modifier un theme
export const updateTheme = async (id, data) => {
    return await mongoose.connection.transaction(
        async (session) => {
            const theme = await Theme.findById(id)
                .session(session);

            if (!theme) {
                throw new AppError(
                    "Theme introuvable",
                    404
                );
            }

            theme.nom = data.nom;

            await theme.save({ session });

            await enregistrerSync(
                "theme",
                theme._id,
                "update",
                session
            );

            return theme;
        }
    );
};

// Supprimer un theme
export const deleteTheme = async (id) => {
    return await mongoose.connection.transaction(
        async (session) => {
            const theme = await Theme.findById(id)
                .session(session);

            if (!theme) {
                throw new AppError(
                    "Theme introuvable",
                    404
                );
            }

            const livre = await Livre.exists({
                themeIds: id
            }).session(session);

            if (livre) {
                throw new AppError(
                    "Suppression impossible : theme utilise par un livre",
                    409
                );
            }

            await Theme.deleteOne(
                { _id: id },
                { session }
            );

            await enregistrerSync(
                "theme",
                theme._id,
                "delete",
                session
            );

            return true;
        }
    );
};

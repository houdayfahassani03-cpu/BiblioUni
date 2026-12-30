import { z } from "zod";
import AppError from "../utils/AppError.js";

const objectIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    "Identifiant MongoDB invalide"
);

const livreSchema = z.object({
    titre: z.string()
        .trim()
        .min(1, "Le titre est obligatoire")
        .max(250),

    auteur: z.string()
        .trim()
        .min(1, "L'auteur est obligatoire")
        .max(150),

    themeIds: z.array(objectIdSchema)
        .default([])
}).strict();

export const validateLivre = (data) => {
    const result = livreSchema.safeParse(data);

    if (!result.success) {
        throw new AppError(
            result.error.issues
                .map(issue => issue.message)
                .join(", "),
            400
        );
    }

    return {
        ...result.data,
        themeIds: [
            ...new Set(
                result.data.themeIds.map(id => id.toLowerCase())
            )
        ]
    };
};
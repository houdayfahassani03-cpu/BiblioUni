import { z } from "zod";
import AppError from "../utils/AppError.js";

const lecteurSchema = z.object({
    nom: z.string()
        .trim()
        .min(2, "Le nom doit contenir au moins 2 caracteres")
        .max(100, "Le nom est trop long"),

    email: z.string()
        .trim()
        .email("Adresse email invalide")
        .optional()
}).strict();

export const validateLecteur = (data) => {
    const result = lecteurSchema.safeParse(data);

    if (!result.success) {
        throw new AppError(
            result.error.issues
                .map(issue => issue.message)
                .join(", "),
            400
        );
    }

    return result.data;
};
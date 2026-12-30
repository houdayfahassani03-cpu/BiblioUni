import { z } from "zod";
import AppError from "../utils/AppError.js";

const objectIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    "Identifiant MongoDB invalide"
);

const empruntSchema = z.object({
    lecteurId: objectIdSchema,

    livreId: objectIdSchema,

    dateRetourPrevue: z.string()
        .datetime({ offset: true })
        .transform(value => new Date(value))

}).strict();

export const validateEmprunt = (data) => {
    const result = empruntSchema.safeParse(data);

    if (!result.success) {
        throw new AppError(
            result.error.issues
                .map(issue => issue.message)
                .join(", "),
            400
        );
    }

    if (result.data.dateRetourPrevue <= new Date()) {
        throw new AppError(
            "La date de retour prevue doit etre dans le futur",
            400
        );
    }

    return result.data;
};
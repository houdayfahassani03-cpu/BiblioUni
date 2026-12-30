import { z } from "zod";

const objectIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    "Identifiant MongoDB invalide"
);

const appreciationSchema = z.object({
    lecteurId: objectIdSchema,
    livreId: objectIdSchema
}).strict();

export const validateAppreciation = (data) => {
    return appreciationSchema.parse(data);
};
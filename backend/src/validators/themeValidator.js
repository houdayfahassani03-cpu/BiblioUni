import { z } from "zod";
import AppError from "../utils/AppError.js";

const themeSchema = z.object({
    nom: z.string()
        .trim()
        .min(2, "Le nom doit contenir au moins 2 caracteres")
        .max(100, "Le nom est trop long")
}).strict();

export const validateTheme = (data) => {
    const result = themeSchema.safeParse(data);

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
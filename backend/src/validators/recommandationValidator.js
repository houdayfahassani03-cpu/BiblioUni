
import { z } from "zod";

// ========================================
// VALIDATION DES PARAMETRES
// ========================================

export const recommandationParamsSchema = z.object({

    lecteurId: z.string()
        .regex(
            /^[a-fA-F0-9]{24}$/,
            "Identifiant du lecteur invalide"
        )
        .transform(value => value.toLowerCase())

});

// ========================================
// VALIDATION DES OPTIONS
// ========================================

export const recommandationQuerySchema = z.object({

    limit: z.coerce.number()
        .int()
        .min(1)
        .max(50)
        .default(10)

}).strict();

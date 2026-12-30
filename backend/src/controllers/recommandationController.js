
import {
    getRecommandations,
    getAllRecommandations
} from "../services/recommandationService.js";

import {
    recommandationParamsSchema,
    recommandationQuerySchema
} from "../validators/recommandationValidator.js";

import AppError from "../utils/AppError.js";

// ========================================
// VALIDATION DE LA REQUETE
// ========================================

const validerRequete = (req) => {

    const params = recommandationParamsSchema
        .safeParse(req.params);

    if (!params.success) {

        throw new AppError(
            "Identifiant du lecteur invalide",
            400
        );
    }

    const query = recommandationQuerySchema
        .safeParse(req.query);

    if (!query.success) {

        throw new AppError(
            "Parametres invalides : limit doit etre compris entre 1 et 50",
            400
        );
    }

    return {

        lecteurId: params.data.lecteurId,

        limit: query.data.limit

    };
};

// ========================================
// ALGORITHME 1 : LECTURES COMMUNES
// ========================================

export const getByLecturesCommunes = async (
    req, res, next
) => {

    try {

        const { lecteurId, limit } =
            validerRequete(req);

        const resultat = await getRecommandations(

            lecteurId,

            "lectures-communes",

            limit

        );

        return res.status(200).json({

            success: true,

            data: resultat

        });

    } catch (error) {

        next(error);

    }
};

// ========================================
// ALGORITHME 2 : LECTEURS SIMILAIRES
// ========================================

export const getByLecteursSimilaires = async (
    req, res, next
) => {

    try {

        const { lecteurId, limit } =
            validerRequete(req);

        const resultat = await getRecommandations(

            lecteurId,

            "lecteurs-similaires",

            limit

        );

        return res.status(200).json({

            success: true,

            data: resultat

        });

    } catch (error) {

        next(error);

    }
};

// ========================================
// ALGORITHME 3 : THEMES FAVORIS
// ========================================

export const getByThemesFavoris = async (
    req, res, next
) => {

    try {

        const { lecteurId, limit } =
            validerRequete(req);

        const resultat = await getRecommandations(

            lecteurId,

            "themes-favoris",

            limit

        );

        return res.status(200).json({

            success: true,

            data: resultat

        });

    } catch (error) {

        next(error);

    }
};

// ========================================
// TOUS LES ALGORITHMES
// ========================================

export const getAll = async (
    req, res, next
) => {

    try {

        const { lecteurId, limit } =
            validerRequete(req);

        const resultat =
            await getAllRecommandations(

                lecteurId,

                limit

            );

        return res.status(200).json({

            success: true,

            data: resultat

        });

    } catch (error) {

        next(error);

    }
};

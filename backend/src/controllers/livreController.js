
import * as livreService from "../services/livreService.js";
import { validateLivre } from "../validators/livreValidator.js";

export const getAll = async (req, res, next) => {
    try {
        const livres = await livreService.getAllLivres();

        res.status(200).json({
            success: true,
            total: livres.length,
            data: livres
        });

    } catch (error) {
        next(error);
    }
};

export const getById = async (req, res, next) => {
    try {
        const livre = await livreService.getLivreById(
            req.params.id
        );

        res.status(200).json({
            success: true,
            data: livre
        });

    } catch (error) {
        next(error);
    }
};

export const create = async (req, res, next) => {
    try {
        const data = validateLivre(req.body);
        const livre = await livreService.createLivre(data);

        res.status(201).json({
            success: true,
            message: "Livre ajoute avec succes",
            data: livre
        });

    } catch (error) {
        next(error);
    }
};

export const update = async (req, res, next) => {
    try {
        const data = validateLivre(req.body);

        const livre = await livreService.updateLivre(
            req.params.id,
            data
        );

        res.status(200).json({
            success: true,
            message: "Livre modifie avec succes",
            data: livre
        });

    } catch (error) {
        next(error);
    }
};

export const remove = async (req, res, next) => {
    try {
        await livreService.deleteLivre(req.params.id);

        res.status(200).json({
            success: true,
            message: "Livre supprime avec succes"
        });

    } catch (error) {
        next(error);
    }
};

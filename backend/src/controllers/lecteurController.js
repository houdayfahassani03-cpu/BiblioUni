import * as lecteurService from "../services/lecteurService.js";
import { validateLecteur } from "../validators/lecteurValidator.js";

export const getAll = async (req, res, next) => {
    try {
        const lecteurs = await lecteurService.getAllLecteurs();

        res.status(200).json({
            success: true,
            total: lecteurs.length,
            data: lecteurs
        });

    } catch (error) {
        next(error);
    }
};

export const getById = async (req, res, next) => {
    try {
        const lecteur = await lecteurService.getLecteurById(
            req.params.id
        );

        res.status(200).json({
            success: true,
            data: lecteur
        });

    } catch (error) {
        next(error);
    }
};

export const create = async (req, res, next) => {
    try {
        const data = validateLecteur(req.body);

        const lecteur = await lecteurService.createLecteur(data);

        res.status(201).json({
            success: true,
            message: "Lecteur ajoute avec succes",
            data: lecteur
        });

    } catch (error) {
        next(error);
    }
};

export const update = async (req, res, next) => {
    try {
        const data = validateLecteur(req.body);

        const lecteur = await lecteurService.updateLecteur(
            req.params.id,
            data
        );

        res.status(200).json({
            success: true,
            message: "Lecteur modifie avec succes",
            data: lecteur
        });

    } catch (error) {
        next(error);
    }
};

export const remove = async (req, res, next) => {
    try {
        await lecteurService.deleteLecteur(req.params.id);

        res.status(200).json({
            success: true,
            message: "Lecteur supprime avec succes"
        });

    } catch (error) {
        next(error);
    }
};
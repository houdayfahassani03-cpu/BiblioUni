
import * as appreciationService from "../services/appreciationService.js";
import { validateAppreciation } from "../validators/appreciationValidator.js";


// Recuperer toutes les appreciations
export const getAll = async (req, res, next) => {
    try {
        const appreciations =
            await appreciationService.getAllAppreciations();

        res.status(200).json({
            success: true,
            total: appreciations.length,
            data: appreciations
        });

    } catch (error) {
        next(error);
    }
};


// Recuperer les appreciations d'un lecteur
export const getByLecteur = async (req, res, next) => {
    try {
        const appreciations =
            await appreciationService.getAppreciationsByLecteur(
                req.params.lecteurId
            );

        res.status(200).json({
            success: true,
            total: appreciations.length,
            data: appreciations
        });

    } catch (error) {
        next(error);
    }
};


// Recuperer les appreciations d'un livre
export const getByLivre = async (req, res, next) => {
    try {
        const appreciations =
            await appreciationService.getAppreciationsByLivre(
                req.params.livreId
            );

        res.status(200).json({
            success: true,
            total: appreciations.length,
            data: appreciations
        });

    } catch (error) {
        next(error);
    }
};


// Creer une appreciation
export const create = async (req, res, next) => {
    try {
        const data = validateAppreciation(req.body);

        const appreciation =
            await appreciationService.createAppreciation(data);

        res.status(201).json({
            success: true,
            message: "Appreciation creee avec succes",
            data: appreciation
        });

    } catch (error) {
        next(error);
    }
};


// Supprimer une appreciation
export const remove = async (req, res, next) => {
    try {
        await appreciationService.deleteAppreciation(
            req.params.id
        );

        res.status(200).json({
            success: true,
            message: "Appreciation supprimee avec succes"
        });

    } catch (error) {
        next(error);
    }
};

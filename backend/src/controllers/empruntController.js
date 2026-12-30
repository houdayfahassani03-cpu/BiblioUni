
import * as empruntService from "../services/empruntService.js";
import { validateEmprunt } from "../validators/empruntValidator.js";

// GET : tous les emprunts
export const getAll = async (req, res, next) => {
    try {
        const emprunts = await empruntService.getAllEmprunts();

        res.status(200).json({
            success: true,
            total: emprunts.length,
            data: emprunts
        });
    } catch (error) {
        next(error);
    }
};

// GET : emprunts en retard
export const getRetards = async (req, res, next) => {
    try {
        const emprunts = await empruntService.getEmpruntsEnRetard();

        res.status(200).json({
            success: true,
            total: emprunts.length,
            data: emprunts
        });
    } catch (error) {
        next(error);
    }
};

// GET : un emprunt
export const getById = async (req, res, next) => {
    try {
        const emprunt = await empruntService.getEmpruntById(
            req.params.id
        );

        res.status(200).json({
            success: true,
            data: emprunt
        });
    } catch (error) {
        next(error);
    }
};

// POST : creer un emprunt
export const create = async (req, res, next) => {
    try {
        const data = validateEmprunt(req.body);

        const emprunt = await empruntService.createEmprunt(data);

        res.status(201).json({
            success: true,
            message: "Emprunt cree avec succes",
            data: emprunt
        });
    } catch (error) {
        next(error);
    }
};

// PATCH : retourner un livre
export const retourner = async (req, res, next) => {
    try {
        const emprunt = await empruntService.retournerEmprunt(
            req.params.id
        );

        res.status(200).json({
            success: true,
            message: "Livre retourne avec succes",
            data: emprunt
        });
    } catch (error) {
        next(error);
    }
};

// PATCH : annuler un emprunt
export const annuler = async (req, res, next) => {
    try {
        const emprunt = await empruntService.annulerEmprunt(
            req.params.id
        );

        res.status(200).json({
            success: true,
            message: "Emprunt annule avec succes",
            data: emprunt
        });
    } catch (error) {
        next(error);
    }
};

// DELETE : supprimer un emprunt annule
export const remove = async (req, res, next) => {
    try {
        await empruntService.deleteEmprunt(req.params.id);

        res.status(200).json({
            success: true,
            message: "Emprunt supprime avec succes"
        });
    } catch (error) {
        next(error);
    }
};

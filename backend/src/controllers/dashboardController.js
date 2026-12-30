
import {
    getDashboard,
    getStatistiquesGenerales,
    getEmpruntsMensuels,
    getTopLivres,
    getEmpruntsEnRetard,
    getRepartitionEmprunts,
    getLivresParTheme
} from "../services/dashboardService.js";

// Dashboard complet

export const getAll = async (req, res, next) => {

    try {

        const data = await getDashboard();

        return res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        next(error);
    }
};

// Statistiques generales

export const getStatistiques = async (req, res, next) => {

    try {

        const data = await getStatistiquesGenerales();

        return res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        next(error);
    }
};

// Emprunts mensuels

export const getMensuels = async (req, res, next) => {

    try {

        const data = await getEmpruntsMensuels();

        return res.status(200).json({
            success: true,
            total: data.length,
            data
        });

    } catch (error) {
        next(error);
    }
};

// Top 5 livres

export const getTop = async (req, res, next) => {

    try {

        const data = await getTopLivres();

        return res.status(200).json({
            success: true,
            total: data.length,
            data
        });

    } catch (error) {
        next(error);
    }
};

// Emprunts en retard

export const getRetards = async (req, res, next) => {

    try {

        const data = await getEmpruntsEnRetard();

        return res.status(200).json({
            success: true,
            total: data.length,
            data
        });

    } catch (error) {
        next(error);
    }
};

// Repartition par statut

export const getRepartition = async (req, res, next) => {

    try {

        const data = await getRepartitionEmprunts();

        return res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        next(error);
    }
};

// Livres par theme

export const getThemes = async (req, res, next) => {

    try {

        const data = await getLivresParTheme();

        return res.status(200).json({
            success: true,
            total: data.length,
            data
        });

    } catch (error) {
        next(error);
    }
};

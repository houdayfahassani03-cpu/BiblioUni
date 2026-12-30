
import * as themeService from "../services/themeService.js";
import { validateTheme } from "../validators/themeValidator.js";

// GET : tous les themes
export const getAll = async (req, res, next) => {
    try {
        const themes = await themeService.getAllThemes();

        res.status(200).json({
            success: true,
            total: themes.length,
            data: themes
        });

    } catch (error) {
        next(error);
    }
};

// GET : un theme
export const getById = async (req, res, next) => {
    try {
        const theme = await themeService.getThemeById(
            req.params.id
        );

        res.status(200).json({
            success: true,
            data: theme
        });

    } catch (error) {
        next(error);
    }
};

// POST : ajouter un theme
export const create = async (req, res, next) => {
    try {
        const data = validateTheme(req.body);

        const theme = await themeService.createTheme(data);

        res.status(201).json({
            success: true,
            message: "Theme ajoute avec succes",
            data: theme
        });

    } catch (error) {
        next(error);
    }
};

// PUT : modifier un theme
export const update = async (req, res, next) => {
    try {
        const data = validateTheme(req.body);

        const theme = await themeService.updateTheme(
            req.params.id,
            data
        );

        res.status(200).json({
            success: true,
            message: "Theme modifie avec succes",
            data: theme
        });

    } catch (error) {
        next(error);
    }
};

// DELETE : supprimer un theme
export const remove = async (req, res, next) => {
    try {
        await themeService.deleteTheme(req.params.id);

        res.status(200).json({
            success: true,
            message: "Theme supprime avec succes"
        });

    } catch (error) {
        next(error);
    }
};


import express from "express";

import {

    getByLecturesCommunes,

    getByLecteursSimilaires,

    getByThemesFavoris,

    getAll

} from "../controllers/recommandationController.js";

const router = express.Router();

// ========================================
// LECTURES COMMUNES
// ========================================

router.get(

    "/:lecteurId/lectures-communes",

    getByLecturesCommunes

);

// ========================================
// LECTEURS SIMILAIRES
// ========================================

router.get(

    "/:lecteurId/lecteurs-similaires",

    getByLecteursSimilaires

);

// ========================================
// THEMES FAVORIS
// ========================================

router.get(

    "/:lecteurId/themes-favoris",

    getByThemesFavoris

);

// ========================================
// TOUTES LES RECOMMANDATIONS
// ========================================

router.get(

    "/:lecteurId",

    getAll

);

export default router;

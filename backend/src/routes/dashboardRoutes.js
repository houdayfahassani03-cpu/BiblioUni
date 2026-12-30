
import express from "express";

import {
    getAll,
    getStatistiques,
    getMensuels,
    getTop,
    getRetards,
    getRepartition,
    getThemes
} from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/", getAll);

router.get("/statistiques", getStatistiques);

router.get("/emprunts-mensuels", getMensuels);

router.get("/top-livres", getTop);

router.get("/retards", getRetards);

router.get("/repartition", getRepartition);

router.get("/livres-par-theme", getThemes);

export default router;

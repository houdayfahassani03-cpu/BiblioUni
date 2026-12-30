
import express from "express";

import {
    getStatus
} from "../controllers/syncController.js";

const router = express.Router();

// ========================================
// STATUT DE SYNCHRONISATION
// ========================================

router.get("/status", getStatus);

export default router;

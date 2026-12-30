import express from "express";
import * as empruntController from "../controllers/empruntController.js";

const router = express.Router();

router.get("/", empruntController.getAll);

router.get("/retards", empruntController.getRetards);

router.get("/:id", empruntController.getById);

router.post("/", empruntController.create);

router.patch("/:id/retour", empruntController.retourner);

router.patch("/:id/annuler", empruntController.annuler);

router.delete("/:id", empruntController.remove);

export default router;
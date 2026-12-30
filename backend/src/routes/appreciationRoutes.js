
import express from "express";
import * as appreciationController from "../controllers/appreciationController.js";

const router = express.Router();


// Recuperer toutes les appreciations
router.get(
    "/",
    appreciationController.getAll
);


// Recuperer les appreciations d'un lecteur
router.get(
    "/lecteur/:lecteurId",
    appreciationController.getByLecteur
);


// Recuperer les appreciations d'un livre
router.get(
    "/livre/:livreId",
    appreciationController.getByLivre
);


// Creer une appreciation
router.post(
    "/",
    appreciationController.create
);


// Supprimer une appreciation
router.delete(
    "/:id",
    appreciationController.remove
);

export default router;

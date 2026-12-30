import express from "express";
import * as lecteurController from "../controllers/lecteurController.js";

const router = express.Router();

router.get("/", lecteurController.getAll);

router.get("/:id", lecteurController.getById);

router.post("/", lecteurController.create);

router.put("/:id", lecteurController.update);

router.delete("/:id", lecteurController.remove);

export default router;
import express from "express";
import * as themeController from "../controllers/themeController.js";

const router = express.Router();

router.get("/", themeController.getAll);

router.get("/:id", themeController.getById);

router.post("/", themeController.create);

router.put("/:id", themeController.update);

router.delete("/:id", themeController.remove);

export default router;``
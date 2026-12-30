import express from "express";
import * as livreController from "../controllers/livreController.js";

const router = express.Router();

router.get("/", livreController.getAll);
router.get("/:id", livreController.getById);
router.post("/", livreController.create);
router.put("/:id", livreController.update);
router.delete("/:id", livreController.remove);

export default router;
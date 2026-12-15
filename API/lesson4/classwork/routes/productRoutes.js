import express from "express";
import { getProducts, getPoductsById, createProduct, updateProduct, deleteProduct } from "../controllers/productController.js";

const router = express.Router();


router.get("/", getProducts);
router.get("/:id", getPoductsById);
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

export default router;

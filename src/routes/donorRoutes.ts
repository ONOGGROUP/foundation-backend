
import express from "express";
import { getAllDonors } from "../controllers/donorController";

const router = express.Router();

// Get all donors
router.post("/donors", getAllDonors);

// Search donors (optional)
router.post("/search", getAllDonors);

export default router;

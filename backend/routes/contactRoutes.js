import express from "express";
import { createContact, getAllContacts } from "../controllers/contactController.js";

const router = express.Router();

// /api/contacts
router.route("/").post(createContact).get(getAllContacts);

export default router;

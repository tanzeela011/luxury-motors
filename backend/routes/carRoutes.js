import express from "express";
import {
  getAllCars,
  getCarById,
  createCar,
  updateCar,
  deleteCar,
} from "../controllers/carController.js";

const router = express.Router();

// /api/cars
router.route("/").get(getAllCars).post(createCar);

// /api/cars/:id
router.route("/:id").get(getCarById).put(updateCar).delete(deleteCar);

export default router;

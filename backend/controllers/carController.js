import Car from "../models/Car.js";

/**
 * Helper to derive a short transmission label for vehicle cards.
 */
function shortenTransmission(value) {
  const text = (value || "").trim();
  if (!text) return "Automatic";
  if (text.length <= 12) return text;
  if (/PDK/i.test(text)) return "8-Spd PDK";
  if (/SSG/i.test(text)) return "7-Spd SSG";
  if (/dual-clutch|DCT/i.test(text)) return "Dual-Clutch";
  return "Automatic";
}

/**
 * Escapes special regex characters so search queries are safe.
 */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * @desc    Get all cars (supports ?search=, ?brand=, ?featured=, ?sort=)
 * @route   GET /api/cars
 * @access  Public
 */
export async function getAllCars(req, res, next) {
  try {
    const { search, brand, featured, sort } = req.query;
    const filter = {};

    // Filter by marque / brand (case-insensitive exact match)
    if (brand && brand !== "all") {
      filter.brand = new RegExp(`^${escapeRegex(brand.trim())}$`, "i");
    }

    // Filter featured cars
    if (featured === "true") {
      filter.featured = true;
    }

    // Search across brand, model, or description
    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ brand: pattern }, { model: pattern }, { description: pattern }];

      // Also match exact numeric year if user typed a 4-digit year
      const numericQuery = Number(search.trim());
      if (Number.isInteger(numericQuery)) {
        filter.$or.push({ year: numericQuery });
      }
    }

    // Determine sort order
    let sortOption = { featured: -1, createdAt: -1 };
    if (sort === "price-asc") {
      sortOption = { price: 1 };
    } else if (sort === "price-desc") {
      sortOption = { price: -1 };
    } else if (sort === "newest") {
      sortOption = { year: -1, createdAt: -1 };
    }

    const cars = await Car.find(filter).sort(sortOption);

    res.status(200).json({
      success: true,
      count: cars.length,
      data: cars,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get a single car by MongoDB ID
 * @route   GET /api/cars/:id
 * @access  Public
 */
export async function getCarById(req, res, next) {
  try {
    const car = await Car.findById(req.params.id);

    if (!car) {
      res.status(404);
      throw new Error("Vehicle not found");
    }

    res.status(200).json({
      success: true,
      data: car,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Create a new car listing
 * @route   POST /api/cars
 * @access  Public (no authentication per project scope)
 */
export async function createCar(req, res, next) {
  try {
    const {
      brand,
      model,
      year,
      price,
      mileage,
      transmission,
      engine,
      power,
      color,
      interior,
      location,
      badge,
      featured,
      image,
      gallery,
      description,
      highlights,
    } = req.body;

    const imagePath = (image || "").trim() || "images/hero-car.jpg";
    const isFeatured = Boolean(featured);

    const newCar = await Car.create({
      brand,
      model,
      year: Number(year),
      price: Number(price),
      mileage: mileage || "Delivery mi",
      transmission: transmission || "Automatic",
      shortTransmission: shortenTransmission(transmission),
      engine,
      power,
      color,
      interior,
      location,
      badge: badge || (isFeatured ? "Featured" : "Available"),
      featured: isFeatured,
      image: imagePath,
      gallery: Array.isArray(gallery) && gallery.length > 0 ? gallery : [imagePath],
      description,
      highlights: Array.isArray(highlights) && highlights.length > 0 ? highlights : undefined,
    });

    res.status(201).json({
      success: true,
      message: "Vehicle created successfully",
      data: newCar,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Update an existing car listing
 * @route   PUT /api/cars/:id
 * @access  Public (no authentication per project scope)
 */
export async function updateCar(req, res, next) {
  try {
    const updates = { ...req.body };

    if (updates.year !== undefined) {
      updates.year = Number(updates.year);
    }
    if (updates.price !== undefined) {
      updates.price = Number(updates.price);
    }
    if (updates.transmission !== undefined) {
      updates.shortTransmission = shortenTransmission(updates.transmission);
    }
    if (updates.featured !== undefined && updates.badge === undefined) {
      updates.badge = updates.featured ? "Featured" : "Available";
    }

    const updatedCar = await Car.findByIdAndUpdate(req.params.id, updates, {
      new: true, // Return the updated document
      runValidators: true, // Re-run schema validators on update
    });

    if (!updatedCar) {
      res.status(404);
      throw new Error("Vehicle not found");
    }

    res.status(200).json({
      success: true,
      message: "Vehicle updated successfully",
      data: updatedCar,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Delete a car listing
 * @route   DELETE /api/cars/:id
 * @access  Public (no authentication per project scope)
 */
export async function deleteCar(req, res, next) {
  try {
    const deletedCar = await Car.findByIdAndDelete(req.params.id);

    if (!deletedCar) {
      res.status(404);
      throw new Error("Vehicle not found");
    }

    res.status(200).json({
      success: true,
      message: "Vehicle deleted successfully",
      data: { id: deletedCar._id },
    });
  } catch (error) {
    next(error);
  }
}

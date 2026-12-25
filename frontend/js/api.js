/* ==========================================================================
   LUXURY MOTORS — REST API Client (Phase 4)
   --------------------------------------------------------------------------
   Centralizes all Fetch API communication between the Vanilla JS frontend
   and the Node.js / Express / MongoDB backend.
   ========================================================================== */

(function () {
  // Override via `window.LUXURY_MOTORS_API_URL` if deploying to another host.
  const BASE_URL = window.LUXURY_MOTORS_API_URL || "http://localhost:5000/api";

  /**
   * Ensures every vehicle object exposes a consistent `id` property
   * alongside MongoDB's native `_id`.
   */
  function normalizeCar(car) {
    if (!car || typeof car !== "object") return car;
    return {
      ...car,
      id: car.id || car._id,
    };
  }

  /**
   * Core Fetch wrapper with clean JSON parsing and error handling.
   */
  async function request(endpoint, options = {}) {
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    };

    let response;
    try {
      response = await fetch(`${BASE_URL}${endpoint}`, config);
    } catch (_networkError) {
      const error = new Error(
        `Unable to reach the Luxury Motors server (${BASE_URL}). Please ensure the backend is running.`
      );
      error.status = 0;
      throw error;
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch (_parseError) {
      payload = null;
    }

    if (!response.ok) {
      const error = new Error(
        payload?.message || `Request failed with status ${response.status}`
      );
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  }

  /**
   * GET /api/cars with optional query parameters:
   * { search, brand, featured, sort }
   */
  async function getCars(params = {}) {
    const query = new URLSearchParams();

    if (params.search && params.search.trim()) {
      query.set("search", params.search.trim());
    }
    if (params.brand && params.brand !== "all") {
      query.set("brand", params.brand);
    }
    if (params.featured === true || params.featured === "true") {
      query.set("featured", "true");
    }
    if (params.sort && params.sort !== "featured") {
      query.set("sort", params.sort);
    }

    const qs = query.toString();
    const res = await request(`/cars${qs ? `?${qs}` : ""}`);
    const list = Array.isArray(res?.data) ? res.data : [];
    return list.map(normalizeCar);
  }

  /**
   * GET /api/cars/:id
   */
  async function getCarById(id) {
    const res = await request(`/cars/${encodeURIComponent(id)}`);
    return normalizeCar(res?.data);
  }

  /**
   * POST /api/cars
   */
  async function createCar(carData) {
    const res = await request("/cars", {
      method: "POST",
      body: JSON.stringify(carData),
    });
    return normalizeCar(res?.data);
  }

  /**
   * PUT /api/cars/:id
   */
  async function updateCar(id, carData) {
    const res = await request(`/cars/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(carData),
    });
    return normalizeCar(res?.data);
  }

  /**
   * DELETE /api/cars/:id
   */
  async function deleteCar(id) {
    return request(`/cars/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  /**
   * POST /api/contacts
   */
  async function submitContact(contactData) {
    return request("/contacts", {
      method: "POST",
      body: JSON.stringify(contactData),
    });
  }

  // Shared formatting & security helpers
  function formatPrice(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  }

  function formatCompactValue(total) {
    if (total >= 1_000_000) {
      return `$${(total / 1_000_000).toFixed(2)}M`;
    }
    return formatPrice(total);
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  window.LuxuryMotorsAPI = {
    BASE_URL,
    getCars,
    getCarById,
    createCar,
    updateCar,
    deleteCar,
    submitContact,
    formatPrice,
    formatCompactValue,
    escapeHtml,
  };
})();

/* ==========================================================================
   LUXURY MOTORS — Manage Cars CRUD Console (Phase 4)
   Connects Add, Edit, Delete, and Refresh operations directly to the
   Express / MongoDB REST API via Fetch API.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const api = window.LuxuryMotorsAPI;
  const form = document.getElementById("carForm");
  const tableBody = document.getElementById("manageTableBody");
  if (!api || !form || !tableBody) return;

  const formTitle = document.getElementById("carFormTitle");
  const submitBtn = document.getElementById("saveCarBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const refreshBtn = document.getElementById("refreshCarsBtn");
  const feedbackEl = document.getElementById("manageFeedback");

  const fields = {
    id: document.getElementById("carId"),
    brand: document.getElementById("carBrand"),
    model: document.getElementById("carModel"),
    year: document.getElementById("carYear"),
    price: document.getElementById("carPrice"),
    mileage: document.getElementById("carMileage"),
    transmission: document.getElementById("carTransmission"),
    image: document.getElementById("carImage"),
    description: document.getElementById("carDescription"),
    featured: document.getElementById("carFeatured"),
  };

  // Delete confirmation modal elements
  const modal = document.getElementById("deleteModal");
  const modalCarName = document.getElementById("deleteModalCarName");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

  let cachedCars = [];
  let pendingDeleteId = null;

  function showFeedback(message, type = "success") {
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.className = `alert alert--${type} is-visible`;
    window.clearTimeout(showFeedback._timer);
    if (type === "success") {
      showFeedback._timer = window.setTimeout(() => {
        feedbackEl.classList.remove("is-visible");
      }, 5000);
    }
  }

  function clearValidationErrors() {
    form.querySelectorAll(".field.is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    form.querySelectorAll(".field__error").forEach((el) => el.remove());
  }

  function setFieldError(input, message) {
    if (!input) return;
    const fieldWrap = input.closest(".field");
    if (!fieldWrap) return;
    fieldWrap.classList.add("is-invalid");
    const err = document.createElement("span");
    err.className = "field__error";
    err.textContent = message;
    fieldWrap.appendChild(err);
  }

  function validateForm() {
    clearValidationErrors();
    let isValid = true;

    if (!fields.brand.value.trim()) {
      setFieldError(fields.brand, "Please select a marque.");
      isValid = false;
    }

    if (fields.model.value.trim().length < 2) {
      setFieldError(fields.model, "Please enter a valid model name.");
      isValid = false;
    }

    const yearVal = Number(fields.year.value);
    if (!fields.year.value || yearVal < 1950 || yearVal > 2030) {
      setFieldError(fields.year, "Enter a year between 1950 and 2030.");
      isValid = false;
    }

    const priceVal = Number(fields.price.value);
    if (!fields.price.value || priceVal <= 0) {
      setFieldError(fields.price, "Enter a price greater than 0.");
      isValid = false;
    }

    return isValid;
  }

  function resetFormMode() {
    form.reset();
    clearValidationErrors();
    fields.id.value = "";
    if (formTitle) formTitle.textContent = "Add New Vehicle";
    if (submitBtn) {
      submitBtn.textContent = "Save Vehicle";
      submitBtn.disabled = false;
    }
    if (cancelEditBtn) cancelEditBtn.hidden = true;
  }

  function setButtonLoading(btn, isLoading, loadingText, defaultText) {
    if (!btn) return;
    btn.disabled = isLoading;
    btn.textContent = isLoading ? loadingText : defaultText;
  }

  async function loadInventory() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="table-loading-cell">
          <div class="table-loading">
            <span class="spinner spinner--sm" aria-hidden="true"></span>
            <span>Loading showroom inventory from MongoDB...</span>
          </div>
        </td>
      </tr>
    `;

    try {
      cachedCars = await api.getCars();
      updateSummaryCards(cachedCars, api);
      renderTable(cachedCars, api);
    } catch (error) {
      updateSummaryCards([], api);
      tableBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 2.5rem 1rem; color: var(--danger);">
            ${api.escapeHtml(error.message)}
          </td>
        </tr>
      `;
      showFeedback(error.message, "error");
    }
  }

  function updateSummaryCards(cars, api) {
    const totalCount = cars.length;
    const featuredCount = cars.filter((car) => car.featured).length;
    const marquesCount = new Set(cars.map((car) => car.brand)).size;
    const totalValue = cars.reduce((sum, car) => sum + (Number(car.price) || 0), 0);

    setText("summaryTotal", totalCount);
    setText("summaryFeatured", featuredCount);
    setText("summaryMarques", marquesCount);
    setText("summaryValue", api.formatCompactValue(totalValue));
  }

  function renderTable(cars, api) {
    const esc = api.escapeHtml;

    if (cars.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
            No vehicles found in MongoDB. Use the form on the left to add your first listing.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = cars
      .map((car) => {
        const badgeClass = car.featured ? "status-badge--featured" : "status-badge--available";
        const badgeLabel = car.featured ? "Featured" : "Available";

        return `
          <tr>
            <td>
              <div class="table-car">
                <img src="${esc(car.image || "images/hero-car.jpg")}" alt="" class="table-car__thumb" />
                <div>
                  <div class="table-car__name">
                    <a href="car-details.html?id=${encodeURIComponent(car.id)}">${esc(car.model)}</a>
                  </div>
                  <div class="table-car__sub">${esc(car.brand)}</div>
                </div>
              </div>
            </td>
            <td>${esc(car.year)}</td>
            <td>${api.formatPrice(car.price)}</td>
            <td><span class="status-badge ${badgeClass}">${badgeLabel}</span></td>
            <td>
              <div class="table-actions">
                <button
                  type="button"
                  class="btn btn--outline-dark btn--sm"
                  data-action="edit"
                  data-id="${esc(car.id)}"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="btn btn--danger-outline btn--sm"
                  data-action="delete"
                  data-id="${esc(car.id)}"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function findCarById(id) {
    return cachedCars.find((car) => String(car.id) === String(id)) || null;
  }

  function openDeleteModal(car) {
    if (!modal) {
      if (window.confirm(`Remove ${car.brand} ${car.model} from MongoDB?`)) {
        performDelete(car.id, car);
      }
      return;
    }

    pendingDeleteId = car.id;
    if (modalCarName) {
      modalCarName.textContent = `${car.year} ${car.brand} ${car.model}`;
    }
    modal.hidden = false;
    confirmDeleteBtn?.focus();
  }

  function closeDeleteModal() {
    pendingDeleteId = null;
    if (modal) modal.hidden = true;
    setButtonLoading(confirmDeleteBtn, false, "Deleting...", "Delete Vehicle");
  }

  async function performDelete(id, car) {
    setButtonLoading(confirmDeleteBtn, true, "Deleting...", "Delete Vehicle");
    try {
      await api.deleteCar(id);
      if (fields.id.value === id) {
        resetFormMode();
      }
      closeDeleteModal();
      await loadInventory();
      showFeedback(
        car
          ? `Removed ${car.brand} ${car.model} from the database.`
          : "Vehicle removed from the database."
      );
    } catch (error) {
      closeDeleteModal();
      showFeedback(error.message, "error");
    }
  }

  // Handle Add / Update submit
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    const editingId = fields.id.value;
    const payload = {
      brand: fields.brand.value.trim(),
      model: fields.model.value.trim(),
      year: Number(fields.year.value),
      price: Number(fields.price.value),
      mileage: fields.mileage.value.trim(),
      transmission: fields.transmission.value.trim(),
      image: fields.image.value.trim(),
      description: fields.description.value.trim(),
      featured: Boolean(fields.featured?.checked),
    };

    // Omit blank optional fields so backend defaults/existing values remain clean
    if (!payload.mileage) delete payload.mileage;
    if (!payload.transmission) delete payload.transmission;
    if (!payload.image) delete payload.image;
    if (!payload.description) delete payload.description;

    setButtonLoading(
      submitBtn,
      true,
      editingId ? "Updating..." : "Saving...",
      editingId ? "Update Vehicle" : "Save Vehicle"
    );

    try {
      if (editingId) {
        const updated = await api.updateCar(editingId, payload);
        showFeedback(`Updated ${updated.brand} ${updated.model} in MongoDB.`);
      } else {
        const created = await api.createCar(payload);
        showFeedback(`Added ${created.brand} ${created.model} to MongoDB.`);
      }

      resetFormMode();
      await loadInventory();
    } catch (error) {
      showFeedback(error.message, "error");
      setButtonLoading(
        submitBtn,
        false,
        editingId ? "Updating..." : "Saving...",
        editingId ? "Update Vehicle" : "Save Vehicle"
      );
    }
  });

  form.addEventListener("reset", () => {
    window.setTimeout(() => {
      clearValidationErrors();
      if (fields.id.value) resetFormMode();
    }, 0);
  });

  cancelEditBtn?.addEventListener("click", resetFormMode);
  refreshBtn?.addEventListener("click", async () => {
    setButtonLoading(refreshBtn, true, "Refreshing...", "Refresh");
    await loadInventory();
    setButtonLoading(refreshBtn, false, "Refreshing...", "Refresh");
  });

  // Table action buttons (Edit / Delete)
  tableBody.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;
    const car = findCarById(id);
    if (!car) return;

    if (action === "edit") {
      clearValidationErrors();
      fields.id.value = car.id;
      fields.brand.value = car.brand;
      fields.model.value = car.model;
      fields.year.value = car.year;
      fields.price.value = car.price;
      fields.mileage.value = car.mileage || "";
      fields.transmission.value = car.transmission || "";
      fields.image.value = car.image || "";
      fields.description.value = car.description || "";
      if (fields.featured) fields.featured.checked = Boolean(car.featured);

      if (formTitle) formTitle.textContent = `Edit ${car.brand} ${car.model}`;
      if (submitBtn) submitBtn.textContent = "Update Vehicle";
      if (cancelEditBtn) cancelEditBtn.hidden = false;

      form.scrollIntoView({ behavior: "smooth", block: "start" });
      fields.model.focus();
    } else if (action === "delete") {
      openDeleteModal(car);
    }
  });

  confirmDeleteBtn?.addEventListener("click", () => {
    if (!pendingDeleteId) return;
    performDelete(pendingDeleteId, findCarById(pendingDeleteId));
  });

  cancelDeleteBtn?.addEventListener("click", closeDeleteModal);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) closeDeleteModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal && !modal.hidden) {
      closeDeleteModal();
    }
  });

  loadInventory();
});

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

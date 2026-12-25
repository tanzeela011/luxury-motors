/* ==========================================================================
   LUXURY MOTORS — Individual Car Details Loader (Phase 4)
   Reads `?id=<mongoId>` from the URL and fetches the vehicle dossier
   directly from the Express / MongoDB backend via Fetch API.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const api = window.LuxuryMotorsAPI;
  const mainImage = document.getElementById("galleryMainImage");
  if (!api || !mainImage) return;

  loadVehiclePage(api, mainImage);
});

async function loadVehiclePage(api, mainImage) {
  const statusEl = document.getElementById("detailsStatus");
  const layoutEl = document.querySelector(".details-layout");
  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get("id");

  showStatus(statusEl, "Loading vehicle details...", "loading");

  try {
    let car = null;
    let allCars = [];

    if (requestedId) {
      // Fetch requested vehicle and related list in parallel
      const [carResult, listResult] = await Promise.allSettled([
        api.getCarById(requestedId),
        api.getCars(),
      ]);

      if (carResult.status === "rejected") {
        throw carResult.reason;
      }
      car = carResult.value;
      allCars = listResult.status === "fulfilled" ? listResult.value : [];
    } else {
      allCars = await api.getCars();
      car = allCars[0] || null;
    }

    if (!car) {
      renderUnavailableState(layoutEl, statusEl, "Vehicle Not Found", "No vehicles are currently listed in the database.");
      return;
    }

    clearStatus(statusEl);
    populateVehicleDetails(car, api);
    renderGallery(car, mainImage, api.escapeHtml);
    renderRelatedCars(allCars, car.id, api);
  } catch (error) {
    const isNotFound = error.status === 404 || error.status === 400;
    const title = isNotFound ? "Vehicle Not Found" : "Unable to Load Vehicle";
    renderUnavailableState(layoutEl, statusEl, title, error.message);
  }
}

function populateVehicleDetails(car, api) {
  const fullName = `${car.brand} ${car.model}`;
  document.title = `${fullName} — Luxury Motors`;

  setText("detailBreadcrumb", car.model);
  setText("detailBrandBanner", `${car.brand} · Flagship Salon`);
  setText("detailTitleBanner", car.model);
  setText("detailDescription", car.description);

  setText("specModel", fullName);
  setText("specYear", car.year);
  setText("specEngine", car.engine);
  setText("specPower", car.power);
  setText("specTransmission", car.transmission);
  setText("specMileage", car.mileage);
  setText("specColor", car.color);
  setText("specInterior", car.interior);
  setText("specLocation", car.location);

  setText("panelBrand", car.brand);
  setText("panelTitle", car.model);
  setText("panelPrice", api.formatPrice(car.price));
  setText("quickYear", car.year);
  setText("quickMileage", car.mileage);
  setText("quickPower", car.power);

  const inquireBtn = document.getElementById("inquireCarBtn");
  if (inquireBtn) {
    inquireBtn.href = `contact.html?car=${encodeURIComponent(fullName)}`;
  }

  const highlightsList = document.getElementById("detailHighlights");
  if (highlightsList && Array.isArray(car.highlights)) {
    highlightsList.innerHTML = car.highlights
      .map((item) => `<li class="highlight-item">${api.escapeHtml(item)}</li>`)
      .join("");
  }
}

function renderGallery(car, mainImage, esc) {
  const thumbsWrap = document.getElementById("galleryThumbs");
  const images =
    Array.isArray(car.gallery) && car.gallery.length > 0
      ? car.gallery
      : [car.image || "images/hero-car.jpg"];

  mainImage.src = images[0];
  mainImage.alt = `${car.year} ${car.brand} ${car.model} exterior view`;

  if (!thumbsWrap) return;

  thumbsWrap.innerHTML = images
    .map(
      (src, idx) => `
      <button
        type="button"
        class="gallery-thumb ${idx === 0 ? "is-active" : ""}"
        data-src="${esc(src)}"
        data-alt="${esc(`${car.brand} ${car.model} view ${idx + 1}`)}"
      >
        <img src="${esc(src)}" alt="${esc(`${car.model} thumbnail ${idx + 1}`)}" />
      </button>
    `
    )
    .join("");

  const thumbs = thumbsWrap.querySelectorAll(".gallery-thumb");
  thumbs.forEach((thumb) => {
    thumb.addEventListener("click", () => {
      const nextSrc = thumb.dataset.src;
      const nextAlt = thumb.dataset.alt || mainImage.alt;
      if (!nextSrc) return;

      mainImage.style.opacity = "0.25";
      window.setTimeout(() => {
        mainImage.src = nextSrc;
        mainImage.alt = nextAlt;
        mainImage.style.opacity = "1";
      }, 140);

      thumbs.forEach((item) => item.classList.remove("is-active"));
      thumb.classList.add("is-active");
    });
  });
}

function renderRelatedCars(allCars, currentId, api) {
  const container = document.getElementById("relatedCarsGrid");
  if (!container) return;

  const esc = api.escapeHtml;
  const related = allCars.filter((item) => String(item.id) !== String(currentId)).slice(0, 3);

  if (related.length === 0) {
    container.innerHTML = `<p class="text-muted">No additional vehicles to display yet.</p>`;
    return;
  }

  container.innerHTML = related
    .map(
      (car) => `
      <article class="car-card">
        <div class="car-card__media">
          <a href="car-details.html?id=${encodeURIComponent(car.id)}">
            <img src="${esc(car.image || "images/hero-car.jpg")}" alt="${esc(car.brand)} ${esc(car.model)}" class="car-card__img" />
          </a>
        </div>
        <div class="car-card__body">
          <span class="car-card__brand">${esc(car.brand)}</span>
          <h3 class="car-card__title">${esc(car.model)}</h3>
          <div class="car-card__footer">
            <div>
              <span class="car-card__price-label">Guide Price</span>
              <span class="car-card__price">${api.formatPrice(car.price)}</span>
            </div>
            <a href="car-details.html?id=${encodeURIComponent(car.id)}" class="btn btn--outline-dark btn--sm">
              View Details
            </a>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

function renderUnavailableState(layoutEl, statusEl, title, message) {
  clearStatus(statusEl);
  setText("detailBreadcrumb", "Unavailable");
  setText("detailBrandBanner", "Inventory Lookup");
  setText("detailTitleBanner", title);

  if (layoutEl) {
    const esc = window.LuxuryMotorsAPI.escapeHtml;
    layoutEl.innerHTML = `
      <div class="error-state" style="grid-column: 1 / -1;" role="alert">
        <h2 class="heading-md">${esc(title)}</h2>
        <p class="lead">${esc(message)}</p>
        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; justify-content: center;">
          <a href="cars.html" class="btn btn--gold">Return to Collection</a>
          <button type="button" class="btn btn--outline-dark" id="retryDetailsBtn">Try Again</button>
        </div>
      </div>
    `;
    document.getElementById("retryDetailsBtn")?.addEventListener("click", () => {
      window.location.reload();
    });
  }
}

function showStatus(el, message, type) {
  if (!el) return;
  if (type === "loading") {
    el.innerHTML = `<span class="spinner spinner--sm" aria-hidden="true"></span><span>${message}</span>`;
    el.className = "alert alert--loading is-visible";
  }
}

function clearStatus(el) {
  if (!el) return;
  el.className = "alert";
  el.innerHTML = "";
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

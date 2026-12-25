/* ==========================================================================
   LUXURY MOTORS — Inventory Listing, Search, Filter & Sort (Phase 4)
   Fetches live vehicle records from MongoDB via the Express REST API:
   - Featured collection on index.html (#featuredCarsGrid)
   - Database-backed search, marque filter & price sort on cars.html (#carsGrid)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const api = window.LuxuryMotorsAPI;
  if (!api) return;

  renderFeaturedCars(api);
  initCarsCatalog(api);
});

/**
 * Loads up to 3 featured vehicles from the backend for index.html.
 */
async function renderFeaturedCars(api) {
  const container = document.getElementById("featuredCarsGrid");
  if (!container) return;

  container.innerHTML = createLoadingMarkup("Loading featured automobiles...");

  try {
    let cars = await api.getCars({ featured: true });
    if (cars.length === 0) {
      cars = await api.getCars();
    }

    if (cars.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3 class="heading-md">Showroom Collection Coming Soon</h3>
          <p class="lead">Add vehicles from the Manage Cars console to display them here.</p>
          <a href="manage-cars.html" class="btn btn--gold">Manage Cars</a>
        </div>
      `;
      return;
    }

    container.innerHTML = cars
      .slice(0, 3)
      .map((car) => createCarCardMarkup(car, api, "power"))
      .join("");
  } catch (error) {
    container.innerHTML = createErrorMarkup(error.message, "retryFeaturedBtn");
    document.getElementById("retryFeaturedBtn")?.addEventListener("click", () => {
      renderFeaturedCars(api);
    });
  }
}

/**
 * Wires database-backed search, marque filtering, price sorting, and reset on cars.html.
 */
async function initCarsCatalog(api) {
  const grid = document.getElementById("carsGrid");
  const filterForm = document.getElementById("filterForm");
  const searchInput = document.getElementById("searchInput");
  const brandFilter = document.getElementById("brandFilter");
  const sortSelect = document.getElementById("sortSelect");
  const resultsCount = document.getElementById("resultsCount");

  if (!grid || !filterForm) return;

  let activeRequestId = 0;
  let searchDebounce = null;

  // Populate marque filter options from MongoDB records
  async function loadBrandOptions() {
    try {
      const allCars = await api.getCars();
      populateBrandOptions(brandFilter, allCars);
    } catch (_error) {
      // Keep default HTML options if initial brand lookup fails
    }
  }

  async function fetchAndRenderCars() {
    const requestId = ++activeRequestId;
    const search = (searchInput?.value || "").trim();
    const brand = brandFilter?.value || "all";
    const sort = sortSelect?.value || "featured";

    grid.innerHTML = createLoadingMarkup("Loading vehicles from database...");

    try {
      const cars = await api.getCars({ search, brand, sort });

      // Ignore out-of-order responses from earlier requests
      if (requestId !== activeRequestId) return;

      if (resultsCount) {
        resultsCount.textContent = String(cars.length);
      }

      if (cars.length === 0) {
        grid.innerHTML = `
          <div class="empty-state">
            <h3 class="heading-md">No Automobiles Match Your Selection</h3>
            <p class="lead">Try clearing your search term or selecting a different marque.</p>
            <button type="button" class="btn btn--outline-dark" id="emptyResetBtn">
              Reset Filters
            </button>
          </div>
        `;
        document.getElementById("emptyResetBtn")?.addEventListener("click", () => {
          filterForm.reset();
          if (brandFilter) brandFilter.value = "all";
          fetchAndRenderCars();
        });
        return;
      }

      grid.innerHTML = cars.map((car) => createCarCardMarkup(car, api, "transmission")).join("");
    } catch (error) {
      if (requestId !== activeRequestId) return;
      if (resultsCount) resultsCount.textContent = "0";
      grid.innerHTML = createErrorMarkup(error.message, "retryCarsBtn");
      document.getElementById("retryCarsBtn")?.addEventListener("click", () => {
        loadBrandOptions();
        fetchAndRenderCars();
      });
    }
  }

  // Event listeners (debounced search prevents excessive API calls)
  searchInput?.addEventListener("input", () => {
    window.clearTimeout(searchDebounce);
    searchDebounce = window.setTimeout(fetchAndRenderCars, 250);
  });

  brandFilter?.addEventListener("change", fetchAndRenderCars);
  sortSelect?.addEventListener("change", fetchAndRenderCars);

  filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    window.clearTimeout(searchDebounce);
    fetchAndRenderCars();
  });

  filterForm.addEventListener("reset", () => {
    window.clearTimeout(searchDebounce);
    window.setTimeout(() => {
      if (brandFilter) brandFilter.value = "all";
      fetchAndRenderCars();
    }, 0);
  });

  // Load brands and apply optional ?brand=... query parameter
  await loadBrandOptions();
  const params = new URLSearchParams(window.location.search);
  const initialBrand = params.get("brand");
  if (initialBrand && brandFilter) {
    brandFilter.value = initialBrand;
  }

  fetchAndRenderCars();
}

function populateBrandOptions(selectEl, cars) {
  if (!selectEl) return;
  const currentValue = selectEl.value || "all";
  const brands = Array.from(new Set(cars.map((car) => car.brand))).sort((a, b) =>
    a.localeCompare(b)
  );

  selectEl.innerHTML = `<option value="all">All Marques</option>`;
  brands.forEach((brand) => {
    const option = document.createElement("option");
    option.value = brand;
    option.textContent = brand;
    selectEl.appendChild(option);
  });

  if (brands.includes(currentValue)) {
    selectEl.value = currentValue;
  }
}

function createCarCardMarkup(car, api, thirdMetric) {
  const esc = api.escapeHtml;
  const engineWords = (car.engine || "Power").split(" ");
  const thirdValue =
    thirdMetric === "power"
      ? `<strong>${esc(car.power || "—")}</strong>${esc(engineWords[engineWords.length - 1] || "Power")}`
      : `<strong>${esc(car.shortTransmission || car.transmission || "Auto")}</strong>Transmission`;

  return `
    <article class="car-card is-visible">
      <div class="car-card__media">
        <a href="car-details.html?id=${encodeURIComponent(car.id)}" aria-label="View ${esc(car.brand)} ${esc(car.model)}">
          <img
            src="${esc(car.image || "images/hero-car.jpg")}"
            alt="${esc(car.year)} ${esc(car.brand)} ${esc(car.model)}"
            class="car-card__img"
          />
        </a>
        ${car.badge ? `<span class="car-card__badge">${esc(car.badge)}</span>` : ""}
      </div>
      <div class="car-card__body">
        <span class="car-card__brand">${esc(car.brand)}</span>
        <h3 class="car-card__title">${esc(car.model)}</h3>
        <div class="car-card__specs">
          <div class="car-card__spec"><strong>${esc(car.year)}</strong>Year</div>
          <div class="car-card__spec"><strong>${esc(car.mileage || "—")}</strong>Mileage</div>
          <div class="car-card__spec">${thirdValue}</div>
        </div>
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
  `;
}

function createLoadingMarkup(message) {
  return `
    <div class="loading-state" role="status" aria-live="polite">
      <span class="spinner" aria-hidden="true"></span>
      <p>${message}</p>
    </div>
  `;
}

function createErrorMarkup(message, retryId) {
  const esc = window.LuxuryMotorsAPI.escapeHtml;
  return `
    <div class="error-state" role="alert">
      <h3 class="heading-md">Unable to Load Vehicles</h3>
      <p class="lead">${esc(message)}</p>
      <button type="button" class="btn btn--gold" id="${esc(retryId)}">Try Again</button>
    </div>
  `;
}

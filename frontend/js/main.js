/* ==========================================================================
   LUXURY MOTORS — Shared UI Script (Vanilla JavaScript)
   Handles presentation-level interactions across all pages:
   - Sticky header styling on scroll
   - Mobile navigation menu toggle
   - Active navigation link highlighting
   - Smooth scroll-reveal animations
   - Footer copyright year

   Page-specific functionality lives in data.js, cars.js, car-details.js,
   manage-cars.js, and contact.js.
   ========================================================================== */

document.documentElement.classList.add("js-enabled");

document.addEventListener("DOMContentLoaded", () => {
  initStickyHeader();
  initMobileNav();
  initActiveNavLink();
  initScrollReveal();
  initFooterYear();
});

/**
 * Adds a solid dark background to the header once the user scrolls down.
 */
function initStickyHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const updateHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  };

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

/**
 * Toggles the responsive mobile navigation drawer.
 */
function initMobileNav() {
  const toggleBtn = document.querySelector(".nav-toggle");
  const navMenu = document.querySelector(".nav-menu");
  if (!toggleBtn || !navMenu) return;

  const closeMenu = () => {
    toggleBtn.classList.remove("is-open");
    navMenu.classList.remove("is-open");
    toggleBtn.setAttribute("aria-expanded", "false");
  };

  toggleBtn.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("is-open");
    toggleBtn.classList.toggle("is-open", isOpen);
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // Close menu after clicking a link on mobile
  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  // Close menu when pressing Escape
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
}

/**
 * Highlights the current page link in the top navigation bar.
 */
function initActiveNavLink() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    if (href === currentPage) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  });
}

/**
 * Gently fades elements into view as the user scrolls down the page.
 */
function initScrollReveal() {
  const revealItems = document.querySelectorAll("[data-reveal]");
  if (revealItems.length === 0) return;

  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  revealItems.forEach((el) => observer.observe(el));
}

/**
 * Keeps the copyright year up to date in the footer.
 */
function initFooterYear() {
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

/* ==========================================================================
   LUXURY MOTORS — Contact Form Validation & API Submission (Phase 4)
   Validates user input client-side and submits inquiries to POST /api/contacts.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const api = window.LuxuryMotorsAPI;
  const form = document.getElementById("contactForm");
  if (!form || !api) return;

  const feedbackEl = document.getElementById("contactFeedback");
  const submitBtn = form.querySelector('button[type="submit"]');
  const defaultSubmitLabel = submitBtn?.textContent || "Submit Inquiry";

  const fields = {
    name: document.getElementById("contactName"),
    email: document.getElementById("contactEmail"),
    phone: document.getElementById("contactPhone"),
    subject: document.getElementById("contactSubject"),
    message: document.getElementById("contactMessage"),
  };

  // Pre-fill subject and message when arriving from car-details.html?car=...
  const params = new URLSearchParams(window.location.search);
  const inquiredCar = params.get("car");
  if (inquiredCar) {
    if (fields.subject) fields.subject.value = "vehicle-inquiry";
    if (fields.message && !fields.message.value.trim()) {
      fields.message.value = `Hello Luxury Motors, I would like to request more details regarding the ${inquiredCar}.`;
    }
  }

  function clearFieldError(input) {
    if (!input) return;
    const wrap = input.closest(".field");
    if (!wrap) return;
    wrap.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    wrap.querySelector(".field__error")?.remove();
  }

  function setFieldError(input, message) {
    if (!input) return;
    clearFieldError(input);
    const wrap = input.closest(".field");
    if (!wrap) return;
    wrap.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    const err = document.createElement("span");
    err.className = "field__error";
    err.textContent = message;
    wrap.appendChild(err);
  }

  function validateField(key) {
    const input = fields[key];
    if (!input) return true;
    const value = input.value.trim();

    if (key === "name") {
      if (value.length < 2) {
        setFieldError(input, "Please enter your full name (at least 2 characters).");
        return false;
      }
    } else if (key === "email") {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailPattern.test(value)) {
        setFieldError(input, "Please enter a valid email address.");
        return false;
      }
    } else if (key === "phone" && value.length > 0) {
      const digits = value.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        setFieldError(input, "Please enter a valid phone number or leave this field blank.");
        return false;
      }
    } else if (key === "subject") {
      if (!value) {
        setFieldError(input, "Please select an inquiry subject.");
        return false;
      }
    } else if (key === "message") {
      if (value.length < 10) {
        setFieldError(input, "Please include a brief message (at least 10 characters).");
        return false;
      }
    }

    clearFieldError(input);
    return true;
  }

  function showFeedback(message, type) {
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.className = `alert alert--${type} is-visible`;
  }

  // Validate fields on blur / clear errors while typing
  Object.keys(fields).forEach((key) => {
    const input = fields[key];
    if (!input) return;

    input.addEventListener("blur", () => {
      if (input.value.trim().length > 0 || key !== "phone") {
        validateField(key);
      }
    });

    input.addEventListener("input", () => {
      if (input.closest(".field")?.classList.contains("is-invalid")) {
        validateField(key);
      }
    });
  });

  // Submit inquiry to backend API
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const allValid = Object.keys(fields)
      .map((key) => validateField(key))
      .every(Boolean);

    if (!allValid) {
      showFeedback("Please review the highlighted fields and try again.", "error");
      const firstInvalid = form.querySelector(
        ".field.is-invalid input, .field.is-invalid select, .field.is-invalid textarea"
      );
      firstInvalid?.focus();
      return;
    }

    const payload = {
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      subject: fields.subject.value,
      message: fields.message.value.trim(),
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
    }

    try {
      const result = await api.submitContact(payload);
      showFeedback(
        result?.message ||
          `Thank you, ${payload.name}. Your inquiry has been saved and our concierge will contact you shortly.`,
        "success"
      );
      form.reset();
    } catch (error) {
      showFeedback(error.message, "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultSubmitLabel;
      }
    }
  });
});

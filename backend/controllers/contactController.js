import Contact from "../models/Contact.js";

/**
 * @desc    Submit a new contact inquiry
 * @route   POST /api/contacts
 * @access  Public
 */
export async function createContact(req, res, next) {
  try {
    const { name, email, phone, subject, message } = req.body;

    const inquiry = await Contact.create({
      name,
      email,
      phone: phone || "",
      subject,
      message,
    });

    res.status(201).json({
      success: true,
      message: "Thank you for contacting Luxury Motors. Your inquiry has been received.",
      data: inquiry,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    List submitted contact inquiries (helpful for testing in Postman)
 * @route   GET /api/contacts
 * @access  Public (no authentication per project scope)
 */
export async function getAllContacts(req, res, next) {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: contacts.length,
      data: contacts,
    });
  } catch (error) {
    next(error);
  }
}

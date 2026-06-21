const { body } = require("express-validator");

const addstadiumVlidation = [
  body("stadiumname")
    .notEmpty()
    .withMessage("Stadium Name is required")
    .isLength({ min: 3 })
    .withMessage("Minimum 3 characters"),

  body("priceperhour")
    .notEmpty()
    .withMessage("Price is required")
    .isNumeric()
    .withMessage("Price must be a number"),

  body("latitude")
    .notEmpty()
    .withMessage("Latitude required")
    .isFloat()
    .withMessage("Latitude must be a number"),

  body("longitude")
    .notEmpty()
    .withMessage("Longitude required")
    .isFloat()
    .withMessage("Longitude must be a number"),
  body("rating")
    .notEmpty()
    .withMessage("rating required")
    .isFloat()
    .withMessage("rating must be a number"),

  body("location").notEmpty().withMessage("Location required"),

  body("selecteddays")
    .notEmpty()
    .withMessage("Selected days required")
    .custom((value) => {
      try {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed)) {
          throw new Error();
        }
        return true;
      } catch (e) {
        throw new Error("Selected days must be a valid JSON array");
      }
    }),

  body("admin_id").notEmpty().withMessage("Admin is required"),
];

module.exports = addstadiumVlidation;

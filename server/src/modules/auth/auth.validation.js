const { body } = require("express-validator");

loginValidator = [
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email"),

  body("password").notEmpty().withMessage("Password is required"),
];
signUpValidator = [
  body("name").notEmpty().withMessage("Name is required"),

  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email"),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters")
    .isStrongPassword()
    .withMessage("Weak Password"),
  body("phone")
    .notEmpty()
    .withMessage("Phone is required")
    .isInt()
    .withMessage("Invailed Number")
    .isLength({ min: 8, max: 8 })
    .withMessage("invailed phone number"),
];
googleValidator = [
  body("name").notEmpty().withMessage("Name is required"),

  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email"),
  body("phone")
    .notEmpty()
    .withMessage("Phone is required")
    .isInt()
    .withMessage("Invailed Number")
    .isLength({ min: 8, max: 8 })
    .withMessage("invailed phone number"),
];
module.exports = { signUpValidator, loginValidator ,googleValidator};

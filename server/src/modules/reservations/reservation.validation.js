const { body } = require("express-validator");

const addBookingValidation = [
  body("user_id").notEmpty().withMessage("user id is required"),
  body("stadium_id")
    .notEmpty()
    .withMessage("Stadium Id is required"),
  body("booking_date")
    .notEmpty()
    .withMessage("booking date is required"),
  body("start_time").notEmpty().withMessage("start time required"),
  body("end_time").notEmpty().withMessage("end time required"),
];

module.exports = addBookingValidation;

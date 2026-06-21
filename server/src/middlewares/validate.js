const { validationResult } = require("express-validator");
const BaseError = require("../errors/BaseError");
const httpStatusCodes = require("../errors/httpStatusCodes");
const fs = require("fs");
module.exports = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.log("Error deleting file:", err);
      });
    }
    if (req.files && Array.isArray(req.files)) {
      req.files.forEach((file) => {
        fs.unlink(file.path, (err) => {
          if (err) console.log("Error deleting file:", err);
        });
      });
    }
    if (
      req.files &&
      typeof req.files === "object" &&
      !Array.isArray(req.files)
    ) {
      Object.values(req.files).forEach((fileArray) => {
        fileArray.forEach((file) => {
          fs.unlink(file.path, (err) => {
            if (err) console.log("Error deleting file:", err);
          });
        });
      });
    }
    return next(
      new BaseError(
        "Validation Error",
        httpStatusCodes.BAD_REQUEST,
        true,
        errors.array()[0].msg,
      ),
    );
  }

  next();
};

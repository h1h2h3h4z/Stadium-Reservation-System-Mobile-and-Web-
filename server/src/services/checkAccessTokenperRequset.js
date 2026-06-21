const BaseError = require("../errors/BaseError");
const httpStatusCodes = require("../errors/httpStatusCodes");
const CheckValidationToken = require("../utils/jwtCheckValidation");

module.exports = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(
        new BaseError(
          "Validation Error",
          401,
          true,
          "Access Token Required"
        )
      );
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return next(
        new BaseError(
          "Validation Error",
          401,
          true,
          "Invalid Access Token"
        )
      );
    }
const checkValidate = CheckValidationToken(token,process.env.JWT_SECRET_KEY);
if(checkValidate==null){
    return next(
        new BaseError(
          "Validation Error",
          401,
          true,
          "Access Token is expired"
        )
      );
}
    

    next();
  } catch (error) {
    next(error);
  }
};
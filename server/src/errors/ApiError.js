const BaseError = require('./BaseError')

class ApiError extends BaseError {
  constructor(statusCode, description, isOperational = true) {
    super('API Error', statusCode, isOperational, description)
  }
}

module.exports = ApiError
const jwt = require('jsonwebtoken');

function generateWebToken(data,expiredTime) {
  const jwtSecretKey = process.env.JWT_SECRET_KEY;

  return jwt.sign(data, jwtSecretKey, {
    expiresIn: expiredTime,
  });
}

module.exports = generateWebToken;
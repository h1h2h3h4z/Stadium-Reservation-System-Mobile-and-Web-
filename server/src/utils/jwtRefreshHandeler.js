const jwt = require('jsonwebtoken');

function generateRefreshWebToken(data,expiredTime) {
  const jwtSecretKey = process.env.JWT_SECRET_REFRESH_KEY;

  return jwt.sign(data, jwtSecretKey, {
    expiresIn: expiredTime,
  });
}

module.exports = generateRefreshWebToken;
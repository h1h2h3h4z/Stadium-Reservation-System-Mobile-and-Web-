const jwt = require('jsonwebtoken');
function CheckValidationToken(token,JWT_SECRET_KEY) {
    try {
        const decode =  jwt.verify(token,JWT_SECRET_KEY);
        return decode;
    } catch (error) {
        return null
    }
    
}
module.exports = CheckValidationToken;
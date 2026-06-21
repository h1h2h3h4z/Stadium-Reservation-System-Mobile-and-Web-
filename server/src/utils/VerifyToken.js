const admin = require('../firebase.js')
const verifyFirebaseToken = async (token) => {
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    return decoded;
  } catch (error) {
    console.error("❌ Token verification failed:", error);
    throw error;
  }
};
module.exports = verifyFirebaseToken;

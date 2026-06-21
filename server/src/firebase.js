const admin = require("firebase-admin");
const serviceAccount = require("../finalproject-7bdc8-firebase-adminsdk-fbsvc-d282f6a21b.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

module.exports = admin;
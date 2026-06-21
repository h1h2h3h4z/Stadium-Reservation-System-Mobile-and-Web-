const pool = require("../config/db");
const admin = require("../firebase");
sendNotification = async (user_id, title, message, type, related_id) => {
  try {
    await pool.query(
      "INSERT INTO notifications(user_id,title,message,type,related_id) VALUES($1,$2,$3,$4,$5)",
      [user_id, title, message, type, related_id],
    );
    const tokenUser = await pool.query(
      "SELECT token FROM user_fcm_tokens WHERE user_id=$1",
      [user_id],
    );
    if (tokenUser.rowCount > 0) {
      // 🔥 Send to ALL user devices
      const tokens = tokenUser.rows.map((row) => row.token);

      const payload = {
        tokens: tokens,

        notification: {
          title: title,
          body: message,
        },

        data: {
          type: type || "default",
          related_id: related_id?.toString() || "",
        },
      };

      await admin.messaging().sendEachForMulticast(payload);
      return "Notification sent successfully";

    }
    return "No tokens found for the user, notification saved in database only";
  } catch (error) {
    return "error sending notification";
  }
};
module.exports = sendNotification;
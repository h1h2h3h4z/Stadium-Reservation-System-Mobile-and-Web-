const pool = require("../config/db");
const cron = require("node-cron");
const sendNotification = require("../services/sendNotification");

const NotifieExpiredBook = () => {
  cron.schedule("* * * * *", async () => {
    try {
      // =========================
      // GET UNPAID PENDING BOOKINGS
      // =========================
      const query = await pool.query(
        `
        SELECT 
          b.id AS booking_id,
          b.user_id,
          b.status,
          b.expired_at
        FROM bookings b
        LEFT JOIN payments p ON p.booking_id = b.id
        WHERE p.id IS NULL
          AND b.status = $1
          AND b.expired_at IS NOT NULL
        `,
        ["pending"]
      );

      if (query.rowCount === 0) return;

      const now = new Date();

      for (const booking of query.rows) {
        const expiredAt = new Date(booking.expired_at);

        // =========================
        // CALCULATE TIME LEFT
        // =========================
        const timeRemaining = expiredAt - now;

        // Notify only if booking expires within next 8 minutes
        if (timeRemaining > 0 && timeRemaining <= 8 * 60 * 1000) {
          // =========================
          // PREVENT DUPLICATE WARNINGS
          // =========================
          const alreadySent = await pool.query(
            `
            SELECT id
            FROM notifications
            WHERE user_id = $1
              AND related_id = $2
              AND title = 'Expired Booking'
              AND type = 'bookings'
            `,
            [booking.user_id, booking.booking_id]
          );

          if (alreadySent.rowCount > 0) continue;

          // =========================
          // SEND WARNING NOTIFICATION
          // =========================
          await sendNotification(
            booking.user_id,
            "Expired Booking",
            `Your booking will expire at ${expiredAt.toLocaleString()}. Please complete payment.`,
            "bookings",
            booking.booking_id
          );

          console.log(
            `🔔 Warning sent to user ${booking.user_id} for booking ${booking.booking_id}`
          );
        }
      }
    } catch (error) {
      console.error("❌ Booking warning cron error:", error);
    }
  });
};

module.exports = NotifieExpiredBook;
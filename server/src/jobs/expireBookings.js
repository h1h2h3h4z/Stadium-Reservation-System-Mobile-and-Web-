const cron = require("node-cron");
const pool = require("../config/db");
const sendNotification = require("../services/sendNotification");

const startExpireBookingsJob = () => {
  cron.schedule("* * * * *", async () => {
    try {
      // =========================
      // FIND BOOKINGS TO EXPIRE
      // =========================
      const expiredBookings = await pool.query(
        `
        SELECT b.id, b.user_id
        FROM bookings b
        WHERE b.status = 'pending'
          AND b.expired_at IS NOT NULL
          AND b.expired_at < NOW()
          AND NOT EXISTS (
            SELECT 1
            FROM payments p
            WHERE p.booking_id = b.id
          )
        `
      );

      if (expiredBookings.rowCount === 0) return;

      // =========================
      // UPDATE STATUS
      // =========================
      await pool.query(
        `
        UPDATE bookings
        SET status = 'expired'
        WHERE status = 'pending'
          AND expired_at IS NOT NULL
          AND expired_at < NOW()
          AND NOT EXISTS (
            SELECT 1
            FROM payments p
            WHERE p.booking_id = bookings.id
          )
        `
      );

      // =========================
      // SEND EXPIRED NOTIFICATION
      // =========================
      for (const booking of expiredBookings.rows) {
        await sendNotification(
          booking.user_id,
          "Booking Expired",
          "Your booking has expired because payment was not completed.",
          "bookings",
          booking.id
        );
      }

      console.log(
        `⛔ Expired ${expiredBookings.rowCount} unpaid bookings`
      );

    } catch (error) {
      console.error("❌ Expire booking cron error:", error);
    }
  });
};

module.exports = startExpireBookingsJob;
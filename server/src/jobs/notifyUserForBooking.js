require("dotenv").config();
const cron = require("node-cron");
const pool = require("../config/db");
const sendEmailBooking = require("../utils/sendEmailBooking");

const NotifyUserForBooking = () => {
  cron.schedule("* * * * *", async () => {
    try {
      const bookings = await pool.query(
        `
        SELECT
          b.id,
          b.user_id,
          b.booking_date,
          t.start_time,
          t.end_time,
          u.name,
          u.email
        FROM bookings b
        JOIN users u ON u.user_id = b.user_id
        JOIN time_slots t ON t.id = b.slot_id
        WHERE b.status = 'verified'
          AND b.booking_date >= CURRENT_DATE
        `,
      );

      for (const booking of bookings.rows) {
        const alreadySent = await pool.query(
          `
          SELECT 1
          FROM game_email_reminders
          WHERE booking_id = $1
          `,
          [booking.id],
        );

        if (alreadySent.rowCount > 0) {
          continue;
        }

        const bookingDate =
          booking.booking_date instanceof Date
            ? booking.booking_date.toISOString().split("T")[0]
            : booking.booking_date;

        const gameDateTime = new Date(
          `${bookingDate} ${booking.start_time}`,
        );

        const now = new Date();

        const diffMinutes = Math.floor(
          (gameDateTime.getTime() - now.getTime()) / (1000 * 60),
        );

        // Send between 120 minutes before game start
        if (diffMinutes <= 120) {
          await sendEmailBooking(
            booking.email,
            booking.start_time,
            booking.end_time,
            booking.booking_date,
            booking.name,
          );

          await pool.query(
            `
            INSERT INTO game_email_reminders
            (booking_id, user_id, email_sent_at)
            VALUES ($1, $2, NOW())
            `,
            [booking.id, booking.user_id],
          );

          console.log(
            `Reminder sent for booking ${booking.id} to ${booking.email}`,
          );
        }
      }
    } catch (error) {
      console.error("Booking reminder cron error:", error);
    }
  });

  console.log("Booking reminder cron started.");
};

module.exports = NotifyUserForBooking;
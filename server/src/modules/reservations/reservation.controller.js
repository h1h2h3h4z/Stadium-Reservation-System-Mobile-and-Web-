const pool = require("../../config/db");
const fs = require("fs");
const httpStatusCodes = require("../../errors/httpStatusCodes");
const stripe = require("../../config/stripe");
const { getSettings } = require("../../services/settingsServices");
const socket = require("../../config/socket");
const sendNotification = require("../../services/sendNotification");
const { start } = require("repl");
const sendEmail = require("../../utils/sendEmail");
const sendNotificationToAdmin = async (
  user_id,
  title,
  message,
  type,
  related_id,
) => {
  socket.emit("sendNotification", {
    user_id,
    title,
    message,
    type,
    related_id,
    date: Date.now(),
  });
  await pool.query(
    "INSERT INTO notifications(user_id,title,message,type,related_id) VALUES($1,$2,$3,$4,$5)",
    [user_id, title, message, type, related_id],
  );
};

class reserveController {
  // ✅ CREATE BOOKING
addBooking = async (req, res, next) => {
  try {
    const { user_id, stadium_id, booking_date, start_time, end_time } =
      req.body;

    await pool.query("BEGIN");

    const stadium = await pool.query(
      "SELECT price_per_hour, admin_id FROM stadiums WHERE id = $1",
      [stadium_id]
    );

    const userBook = await pool.query(
      "SELECT * FROM users WHERE user_id = $1",
      [user_id]
    );

    if (stadium.rowCount === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({
        message: "Stadium not found",
      });
    }

    const pricePerHour = Number(stadium.rows[0].price_per_hour);

    const start = new Date(`1970-01-01T${start_time}`);
    const end = new Date(`1970-01-01T${end_time}`);

    const duration = (end - start) / (1000 * 60 * 60);

    if (duration <= 0) {
      await pool.query("ROLLBACK");
      return res.status(400).json({
        message: "Invalid time range",
      });
    }

    // Base price
    let total_price = duration * pricePerHour;

    // ==========================
    // Apply discount if exists
    // ==========================
    const discountResult = await pool.query(
      "SELECT * FROM stadium_discounts WHERE stadium_id = $1",
      [stadium_id]
    );

    const toMins = (time) => {
      const [h, m] = time.split(":");
      return parseInt(h, 10) * 60 + parseInt(m, 10);
    };

    const bookingDay = new Date(booking_date).getDay();

    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];

    const bookingDayName = days[bookingDay];

    const bookingStartMin = toMins(start_time);
    const bookingEndMin = toMins(end_time);

    let appliedDiscount = 0;

    for (const discount of discountResult.rows) {
      if (discount.day_of_week !== bookingDayName) {
        continue;
      }

      const discountStartMin = toMins(discount.start_time);
      const discountEndMin = toMins(discount.end_time);

      const overlaps =
        bookingStartMin < discountEndMin &&
        bookingEndMin > discountStartMin;

      if (overlaps) {
        appliedDiscount = Number(discount.discount_percent);

        total_price =
          total_price * ((100 - appliedDiscount) / 100);

        break; // apply first matching discount
      }
    }

    total_price = Number(total_price.toFixed(2));

    const timeSlot = await pool.query(
      `INSERT INTO time_slots(start_time, end_time)
       VALUES($1, $2)
       RETURNING id`,
      [start_time, end_time]
    );

    const booking = await pool.query(
      `INSERT INTO bookings
      (
        user_id,
        stadium_id,
        booking_date,
        total_price,
        slot_id,
        expired_at
      )
      VALUES
      (
        $1,
        $2,
        $3,
        $4,
        $5,
        NOW() + INTERVAL '2 hours'
      )
      RETURNING id`,
      [
        user_id,
        stadium_id,
        booking_date,
        total_price,
        timeSlot.rows[0].id,
      ]
    );

    await sendNotificationToAdmin(
      stadium.rows[0].admin_id,
      "New Book Available",
      `${userBook.rows[0].name} has a new booking`,
      "bookings",
      booking.rows[0].id
    );

    await pool.query("COMMIT");

    return res.status(200).json({
      success: true,
      booking_id: booking.rows[0].id,
      total_price,
      discount_percent: appliedDiscount,
    });
  } catch (err) {
    await pool.query("ROLLBACK");
    next(err);
  }
};
  getBookingDetails = async (req, res, next) => {
    try {
      const { bookingId } = req.params;
      const query = await pool.query(
        "SELECT stadium_id FROM bookings WHERE id=$1",
        [bookingId],
      );
      if (query.rowCount === 0) {
        return res.status(404).json({ message: "Booking not found" });
      }
      const getStadium = await pool.query(
        `SELECT s.id,s.name,s.description,s.capacity,s.location,s.latitude,s.longitude,
         s.price_per_hour,s.rating,s.is_active,u.phone AS admin_phone_number,
         COALESCE(JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT('id', f.id,'name', f.name,'icon', f.icon)) FILTER (WHERE f.id IS NOT NULL),'[]'::jsonb) AS features,
         COALESCE(JSONB_AGG(DISTINCT si.image_url) FILTER (WHERE si.image_url IS NOT NULL),'[]'::jsonb) AS images,
         COALESCE(JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT('day', sa.day_of_week,'openTime', sa.open_time,'closeTime', sa.close_time)) FILTER (WHERE sa.id IS NOT NULL),'[]'::jsonb) AS availability
         FROM stadiums s
         LEFT JOIN stadium_images si ON s.id = si.stadium_id
         LEFT JOIN stadium_availability sa ON s.id = sa.stadium_id
         LEFT JOIN users u ON s.admin_id = u.user_id
         LEFT JOIN stadium_features sf ON s.id = sf.stadium_id
         LEFT JOIN features f ON f.id = sf.feature_id
         WHERE s.id = $1
         GROUP BY s.id, u.phone`,
        [query.rows[0].stadium_id],
      );
      res.status(httpStatusCodes.OK).send(getStadium.rows);
    } catch (error) {
      next(error);
    }
  };

  // ✅ STRIPE PAYMENT
  payment = async (req, res) => {
    try {
      const { booking_id, user_id, use_points } = req.body;

      if (!booking_id || !user_id || use_points == null) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing parameters" });
      }

      const settings = await getSettings();
      console.log("settings", settings); // ✅ FIX 3: was just ("settings", settings) — missing console.log

      const booking = await pool.query(
        "SELECT total_price FROM bookings WHERE id = $1 AND status != $2",
        [booking_id, "expired"],
      );

      if (booking.rowCount === 0) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "Booking is expired" });
      }

      const price = Number(booking.rows[0].total_price);
      let usedPoints = 0;
      let finalPrice = price;

      if (use_points && settings.points_enabled == "true") {
        const query = await pool.query(
          "SELECT points_balance FROM users WHERE user_id=$1",
          [user_id],
        );
        const points = Number(query.rows[0].points_balance);

        if (points < Number(settings.points_min_redeem)) {
          return res.status(httpStatusCodes.BAD_REQUEST).json({
            status: "error",
            message: "Your points number less than 20",
          });
        }

        let maxDiscount =
          (price * Number(settings.points_max_redeem_percentage)) / 100;
        let pointsDiscount = points / Number(settings.points_redeem_rate);
        let allowedDiscount = Math.min(maxDiscount, pointsDiscount);

        usedPoints = Math.floor(
          allowedDiscount * Number(settings.points_redeem_rate),
        );
        finalPrice = price - allowedDiscount;
        if (finalPrice < 0) finalPrice = 0;
      }

      const amount = Math.round(finalPrice * 100);

      const paymentIntent = await stripe.paymentIntents.create({
        amount,
        currency: "usd",
        automatic_payment_methods: { enabled: true },
        metadata: {
          booking_id: booking_id.toString(),
          user_id: user_id.toString(),
          used_points: usedPoints.toString(),
          discount_ammount: (price - finalPrice).toString(),
        },
      });

      return res.status(httpStatusCodes.OK).json({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      });
    } catch (error) {
      res
        .status(httpStatusCodes.INTERNAL_SERVER)
        .json({ error: error.message });
    }
  };

  confirmPayment = async (req, res, next) => {
    try {
      const { booking_id, paymentIntentId } = req.body;

      if (!booking_id || !paymentIntentId) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .json({ status: "error", message: "Missing data" });
      }

      await pool.query("BEGIN");

      const settings = await getSettings();

      const booking = await pool.query("SELECT * FROM bookings WHERE id = $1", [
        booking_id,
      ]);
      const existingPayment = await pool.query(
        "SELECT id FROM payments WHERE transaction_id = $1",
        [paymentIntentId],
      );
      if (existingPayment.rowCount > 0) {
        await pool.query("ROLLBACK");
        return res
          .status(200)
          .json({ status: "success", message: "Already processed" });
      }
      if (booking.rowCount === 0) {
        await pool.query("ROLLBACK");
        return res
          .status(httpStatusCodes.NOT_FOUND)
          .json({ status: "error", message: "Booking not found" });
      }

      const stadium = await pool.query("SELECT * FROM stadiums WHERE id = $1", [
        booking.rows[0].stadium_id,
      ]);

      const user = await pool.query("SELECT * FROM users WHERE user_id = $1", [
        booking.rows[0].user_id,
      ]);

      const price = Number(booking.rows[0].total_price);

      const stripeIntent =
        await stripe.paymentIntents.retrieve(paymentIntentId);
      if (stripeIntent.status !== "succeeded") {
        await pool.query("ROLLBACK");
        return res.status(400).json({
          status: "error",
          message: `Payment not completed: ${stripeIntent.status}`,
        });
      }
      // ✅ FIX 4: removed unused getpoints query
      const usedPoints = Number(stripeIntent.metadata.used_points || 0);
      const discountAmount = usedPoints / Number(settings.points_redeem_rate);
      const userId = stripeIntent.metadata.user_id;

      if (!userId) {
        await pool.query("ROLLBACK");
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .json({ status: "error", message: "Invalid payment metadata" });
      }

      const finalPrice = price - discountAmount;
      const fees =
        (finalPrice * Number(settings.platform_fee_percentage)) / 100;
      const adminAmount = finalPrice - fees;
      const payment = await pool.query(
        `INSERT INTO payments(
          booking_id, amount, admin_amount, platform_fee,
          points_discount, method, status, transaction_id, paid_at
        ) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [
          booking_id,
          finalPrice,
          adminAmount,
          fees,
          discountAmount,
          "card",
          "verified",
          paymentIntentId,
          new Date(Date.now()),
        ],
      );

      await pool.query(
        `UPDATE bookings SET status='verified', final_price=$1, points_used=$2 WHERE id=$3`,
        [finalPrice, usedPoints, booking_id],
      );

      await pool.query("COMMIT");

      if (settings.points_enabled === "true") {
        if (usedPoints > 0) {
          await pool.query(
            "UPDATE users SET points_balance = points_balance - $1 WHERE user_id = $2",
            [usedPoints, userId],
          );
          await pool.query(
            `INSERT INTO points_transactions(user_id,points,type,reason,reference_id)
             VALUES($1,$2,$3,$4,$5)`,
            [userId, usedPoints, "spend", "booking", booking_id],
          );
          await sendNotification(
            userId,
            "Points Redeemed",
            `System redeemed ${usedPoints} points for booking #${booking_id}`,
            "system",
            booking_id,
          );
        }

        if (settings.points_on_verified_only === "true") {
          let earnedPoints = Math.floor(
            finalPrice * Number(settings.points_earn_rate),
          );
          const maxPoints = Number(settings.points_max_earn_per_booking);
          if (earnedPoints > maxPoints) earnedPoints = maxPoints;

          if (earnedPoints > 0) {
            await pool.query(
              "UPDATE users SET points_balance = points_balance + $1 WHERE user_id = $2",
              [earnedPoints, userId],
            );
            await pool.query(
              `INSERT INTO points_transactions(user_id,points,type,reason,reference_id)
               VALUES($1,$2,$3,$4,$5)`,
              [userId, earnedPoints, "earn", "booking", booking_id],
            );
            await sendNotification(
              userId,
              "Points Earned",
              `You earned ${earnedPoints} points from booking #${booking_id}`,
              "system",
              booking_id,
            );
          }
        }
      }

      await sendNotificationToAdmin(
        stadium.rows[0].admin_id,
        "Payment Available",
        `${user.rows[0].name} paid ${adminAmount}`,
        "payment",
        payment.rows[0].id,
      );

      return res.status(httpStatusCodes.OK).json({ status: "success" });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  };

  // ✅ CASH PAYMENT
  payByCash = async (req, res, next) => {
    try {
      const { booking_id } = req.body;

      if (booking_id == null || booking_id === "") {
        return res
          .status(httpStatusCodes.NOT_FOUND)
          .send({ status: "error", message: "book id required" });
      }

      const booking = await pool.query(
        "SELECT * FROM bookings WHERE id = $1 AND status != $2",
        [booking_id, "expired"],
      );

      // ✅ FIX 5: check rowCount BEFORE accessing rows[0] for stadium/user queries
      if (booking.rowCount === 0) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "Booking is expired" });
      }

      const stadium = await pool.query("SELECT * FROM stadiums WHERE id = $1", [
        booking.rows[0].stadium_id,
      ]);

      const user = await pool.query("SELECT * FROM users WHERE user_id = $1", [
        booking.rows[0].user_id,
      ]);

      const price = Number(booking.rows[0].total_price);

      const payment = await pool.query(
        `INSERT INTO payments(booking_id,amount,method,status,paid_at,admin_amount,platform_fee,points_discount)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [
          booking_id,
          price,
          "cash",
          "pending",
          new Date(Date.now()),
          price,
          0,
          0,
        ],
      );

      await sendNotificationToAdmin(
        stadium.rows[0].admin_id,
        "Payment Available",
        `${user.rows[0].name} selected to pay ${price} at stadium`,
        "payment",
        payment.rows[0].id,
      );

      return res
        .status(httpStatusCodes.OK)
        .json({ status: "pending cash payment" });
    } catch (error) {
      next(error);
    }
  };

  // ✅ CHECK PAYMENT STATUS
  checkBookingStatus = async (req, res, next) => {
    try {
      const { booking_id } = req.body;

      const result = await pool.query(
        "SELECT * FROM payments WHERE booking_id = $1",
        [booking_id],
      );

      if (result.rowCount > 0) {
        res.status(200).json({ check: false });
      } else {
        res.status(200).json({ check: true });
      }
    } catch (err) {
      next(err);
    }
  };
checkBookinguser = async (req, res, next) => {
  try {
    const { userid } = req.params;

    const result = await pool.query(
      `SELECT 
          b.id,
          b.total_price from bookings as b 
       WHERE b.user_id = $1
         AND b.status != $2
         AND NOT EXISTS (
           SELECT 1
           FROM payments p
           WHERE p.booking_id = b.id
         )
       ORDER BY b.id DESC
       LIMIT 1`,
      [userid, "expired"]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({ booking_id: null });
    }

    const booking = result.rows[0];

   
console.log(booking.id,booking.total_price);

    return res.status(200).json({
      booking_id: booking.id,
      total_price: Number(booking.total_price),
    });
  } catch (error) {
    next(error);
  }
};
  // ✅ FIX 6: SQL syntax error — extra quote at end of query string
  checkBookingStatusAfterLogin = async (req, res, next) => {
    try {
      const { booking_id } = req.body;

      const result = await pool.query(
        "SELECT * FROM payments WHERE booking_id = $1", // removed rogue ' at end
        [booking_id],
      );

      if (result.rowCount > 0) {
        res.status(200).json({ check: false });
      } else {
        res.status(200).json({ check: true });
      }
    } catch (err) {
      next(err);
    }
  };

  // ✅ WISH PAYMENT
  paywithwhish = async (req, res, next) => {
    const file = req.file;

    try {
      const { booking_id, uploaded_by, note } = req.body;

      const booking = await pool.query(
        "SELECT * FROM bookings WHERE id = $1 AND status != $2",
        [booking_id, "expired"],
      );

      // ✅ FIX 7: check rowCount BEFORE accessing rows[0] for stadium/user queries
      if (booking.rowCount === 0) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .json({ status: "error", message: "Booking is expired" });
      }

      const stadium = await pool.query("SELECT * FROM stadiums WHERE id = $1", [
        booking.rows[0].stadium_id,
      ]);

      const user = await pool.query("SELECT * FROM users WHERE user_id = $1", [
        booking.rows[0].user_id,
      ]);

      const price = Number(booking.rows[0].total_price);
      const proofImagePath = file
        ? `/uploads/prooveImages/${file.filename}`
        : null;

      await pool.query("BEGIN");

      const payment = await pool.query(
        `INSERT INTO payments(booking_id,amount,method,status,paid_at,admin_amount,platform_fee,points_discount)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [
          booking_id,
          price,
          "whish",
          "pending",
          new Date(Date.now()),
          price,
          0,
          0,
        ],
      );

      await pool.query(
        `INSERT INTO payment_proofs(payment_id,image_url,uploaded_by,note,status)
         VALUES($1,$2,$3,$4,$5)`,
        [
          payment.rows[0].id,
          proofImagePath,
          uploaded_by,
          note || "",
          "pending",
        ],
      );

      await sendNotificationToAdmin(
        stadium.rows[0].admin_id,
        "Payment Available",
        `${user.rows[0].name} paid ${price} by whish`,
        "payment",
        payment.rows[0].id,
      );

      await pool.query("COMMIT");
      res.status(httpStatusCodes.OK).json({ status: "success" });
    } catch (error) {
      await pool.query("ROLLBACK");

      if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      next(error);
    }
  };

  getMyBookings = async (req, res, next) => {
    try {
      const { userid } = req.params;
      const query = await pool.query(
        `SELECT b.id, stadium_id, booking_date, total_price, status, start_time, end_time , EXISTS (
        SELECT 1
        FROM reviews r
        WHERE r.user_id = b.user_id
          AND r.stadium_id = b.stadium_id
          AND r.booking_id = b.id
    ) AS rated
         FROM bookings AS b
         RIGHT JOIN time_slots AS t ON b.slot_id = t.id
         WHERE user_id = $1 ORDER BY b.booking_date DESC`, 
        [userid],
      );
      res.status(httpStatusCodes.OK).send(query.rows);
    } catch (error) {
      next(error);
    }
  };
getRatingUser = async (req, res, next) => {
    try {
      const userId = req.params.userId;
      if (!userId) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .json({ status: "error", message: "Missing user ID" });
      }
      const summary = await pool.query(
  `
  SELECT
      COUNT(*) AS total_reviews,
      ROUND(AVG(rating)::numeric, 1) AS average_given_rating
  FROM reviews
  WHERE user_id = $1
  `,
  [userId]
);

const reviews = await pool.query(
  `
  SELECT
      r.id AS review_id,
      r.booking_id,
      r.stadium_id,
      s.name AS stadium_name,
      r.rating,
      r.comment,
      r.created_at
  FROM reviews r
  JOIN stadiums s ON s.id = r.stadium_id
  WHERE r.user_id = $1
  ORDER BY r.created_at DESC
  `,
  [userId]
);

res.json([{
  total_reviews: Number(summary.rows[0].total_reviews),
  average_given_rating:
      Number(summary.rows[0].average_given_rating || 0),
  reviews: reviews.rows
}]);
    } catch (error) {
      next(error);
    }
}
  getPayments = async (req, res, next) => {
    try {
      const { userId } = req.params;
      const query = await pool.query(
        `SELECT p.id, p.booking_id, p.method, p.status, p.transaction_id, p.amount, p.paid_at
         FROM payments AS p
         INNER JOIN bookings AS b ON p.booking_id = b.id
         WHERE b.user_id = $1 order by p.paid_at desc`,
        [userId],
      );
      res.status(httpStatusCodes.OK).send(query.rows);
    } catch (error) {
      next(error);
    }
  };
  submitReview = async (req, res, next) => {
    try {
      const { user_id, booking_id, stadium_id, rating, comment } = req.body;

      // ── Validation ─────────────────────────────────────────────
      if (
        user_id == null ||
        booking_id == null ||
        stadium_id == null ||
        rating == null
      ) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "failed",
          message: "user_id, booking_id, stadium_id and rating are required",
        });
      }

      // Optional rating range validation
      if (rating < 1 || rating > 5) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "failed",
          message: "Rating must be between 1 and 5",
        });
      }

      // ── Prevent duplicate review for same booking ─────────────
      const checkReview = await pool.query(
        `SELECT * FROM reviews 
       WHERE user_id = $1 AND stadium_id = $2 AND booking_id = $3`,
        [user_id, stadium_id, booking_id],
      );

      if (checkReview.rowCount > 0) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "failed",
          message: "You already reviewed this booking",
        });
      }

      // ── Insert Review ─────────────────────────────────────────
      const queryReview = await pool.query(
        `INSERT INTO reviews 
       (user_id, stadium_id, rating, comment, booking_id) 
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
        [user_id, stadium_id, rating, comment || null, booking_id],
      );

      // ── Load settings + data ─────────────────────────────────
      const settings = await getSettings();

      const user = await pool.query(`SELECT * FROM users WHERE user_id = $1`, [
        user_id,
      ]);

      const stadium = await pool.query(`SELECT * FROM stadiums WHERE id = $1`, [
        stadium_id,
      ]);

      // ── Points System ────────────────────────────────────────
      if (settings.points_enabled === "true") {
        await pool.query(
          `UPDATE users
         SET points_balance = points_balance + $1
         WHERE user_id = $2`,
          [Number(settings.points_earn_rate), user_id],
        );
        await pool.query(
          "insert into points_transactions(user_id,points,type,reason,reference_id) values($1,$2,$3,$4,$5)",
          [
            user_id,
            settings.points_earn_rate,
            "earn",
            "review",
            queryReview.rows[0].id,
          ],
        );
        await sendNotification(
          user_id,
          "Points Earned",
          `You earned ${settings.points_earn_rate} points from rating #${queryReview.rows[0].id}`,
          "system",
          queryReview.rows[0].id,
        );
      }

      // ── Notify Stadium Admin ─────────────────────────────────
      if (stadium.rowCount > 0) {
        await sendNotificationToAdmin(
          stadium.rows[0].admin_id,
          "New Review Available",
          `${user.rows[0].name} submitted a new review`,
          "review",
          queryReview.rows[0].id,
        );
      }

      // ── Success Response ─────────────────────────────────────
      res.status(httpStatusCodes.OK).send({
        status: "success",
        message: "Review submitted successfully",
        review_id: queryReview.rows[0].id,
      });
    } catch (error) {
      next(error);
    }
  };
  getUsersStadium = async (req, res, next) => {
    try {
      const { stadiumId } = req.params;
      if (!stadiumId) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing parameters" });
      }

      const query = await pool.query(
        "select user_id from bookings where booking_date >= CURRENT_DATE and stadium_id = $1 group by user_id",
        [stadiumId],
      );
      return res
        .status(httpStatusCodes.OK)
        .send({ status: "success", data: query.rows });
    } catch (error) {
      next(error);
    }
  };
  getUsersDetailsStadium = async (req, res, next) => {
    try {
      const { stadiumId } = req.params;
      if (!stadiumId) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing parameters" });
      }
      const query = await pool.query(
        `
    SELECT 
    u.user_id,

    json_build_object(
        'full_name', u.name,
        'phone', u.phone,
        'email', u.email,
        'profile_image', u.profile_image
    ) AS personal_info,

    json_build_object(
        'role', u.role,
        'account_status', u.status,
        'is_verified', u.is_verified
    ) AS account_status,

    json_build_object(
        'total_bookings', COUNT(b.id),

        'completed_bookings', (
            SELECT COUNT(*)
            FROM bookings bo
            WHERE bo.user_id = u.user_id
              AND bo.status = 'verified'
        ),

        'cancelled_bookings', (
            SELECT COUNT(*)
            FROM bookings bo
            WHERE bo.user_id = u.user_id
              AND bo.status = 'rejected'
        ),

        'expired_bookings', (
            SELECT COUNT(*)
            FROM bookings bo
            WHERE bo.user_id = u.user_id
              AND bo.status = 'expired'
        ),

        'pending_bookings', (
            SELECT COUNT(*)
            FROM bookings bo
            WHERE bo.user_id = u.user_id
              AND bo.status = 'pending'
        ),

        'total_spent', COALESCE(SUM(p.amount), 0),

        'currency', 'USD',

        'loyalty_points', u.points_balance
    ) AS statistics,

    json_build_object(
        'joined_at', u.created_at,
        'last_login', u.last_login
    ) AS meta

FROM users u
LEFT JOIN bookings b 
    ON b.user_id = u.user_id
LEFT JOIN payments p 
    ON p.booking_id = b.id
where b.id is not null and b.stadium_id=$1 and b.booking_date >= CURRENT_DATE
GROUP BY 
    u.user_id,
    u.name,
    u.phone,
    u.email,
    u.profile_image,
    u.role,
    u.status,
    u.is_verified,
    u.points_balance,
    u.created_at,
    u.last_login;`,
        [stadiumId],
      );
      return res
        .status(httpStatusCodes.OK)
        .send({ status: "success", data: query.rows });
    } catch (error) {
      next(error);
    }
  };
  editBook = async (req, res, next) => {
    try {
      const { bookId } = req.params;
      const { newStartTime, newEndTime, bookDate ,userid} = req.body;
      
      await pool.query("BEGIN");
    const selectslotid = await pool.query("select slot_id from bookings where id=$1",[bookId])
      
      const insertquery = await pool.query(
        "insert into time_slots(start_time,end_time) values($1,$2) returning id",
        [newStartTime, newEndTime],
      );
     const bookquery =  await pool.query(
        "update bookings set booking_date=$1 , slot_id=$2 ,updated_at=NOW() where id=$3 returning id",
        [bookDate, insertquery.rows[0].id, bookId],
      );
    await pool.query("delete from time_slots where id=$1",[selectslotid.rows[0].slot_id])
      await pool.query("COMMIT");
      await sendNotification(
          userid,
          "Admin Edit Book",
          `Admin edit your booking`,
          "bookings",
          bookquery.rows[0].id,
        );
      res.status(httpStatusCodes.OK).send({ status: "success" });
    } catch (error) {
      await pool.query("ROLLBACK");

      next(error);
    }
  };
 editBookWithTime = async(req,res,next)=>{
  try {
    const {bookId} = req.params
    const {newStartTime,newEndTime,userid} = req.body
    await pool.query("BEGIN")
    const getPerHour = await pool.query("select price_per_hour from stadiums left join bookings on bookings.stadium_id=stadiums.id where bookings.id=$1",[bookId])
   const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
const durationHours =
  (toMinutes(newEndTime) - toMinutes(newStartTime)) / 60;

const newPrice =
  durationHours * Number(getPerHour.rows[0].price_per_hour);    const checkIfPay = await pool.query("select * from payments where booking_id=$1",[bookId])
    if(checkIfPay.rowCount > 0){
      return res.status(httpStatusCodes.BAD_REQUEST).send({status:"error",message :"Player Already Pay"})
    }
    const getOldSlotId = await pool.query("select slot_id from bookings where id=$1",[bookId])
    const insertTime = await pool.query("insert into time_slots(start_time,end_time) values($1,$2) returning id",[newStartTime,newEndTime]);
    const updatequery = await pool.query("update bookings set slot_id=$1 , total_price=$2 ,updated_at=NOW() where id=$3 returning id",[insertTime.rows[0].id,newPrice,bookId])
    await pool.query("delete from time_slots where id=$1",[getOldSlotId.rows[0].slot_id])
    await pool.query("COMMIT")
 await sendNotification(
          userid,
          "Admin Edit Book",
          `Admin edit your booking you should pay ${newPrice} $`,
          "bookings",
          updatequery.rows[0].id,
        );
    return res.status(httpStatusCodes.OK).send({status:"success"})
    


  } catch (error) {
        await pool.query("ROLLBACK")

    next(error)
  }
  }
  getAllReservations = async(req,res,next)=>{
    try {
      const query = await pool.query(
        `SELECT b.id, b.booking_date, b.total_price, b.status, s.name AS stadium_name,
         u.name AS user_name,u.profile_image,u.email, t.start_time, t.end_time
         FROM bookings b
         JOIN stadiums s ON b.stadium_id = s.id
         JOIN users u ON b.user_id = u.user_id
         JOIN time_slots t ON b.slot_id = t.id
         ORDER BY b.booking_date DESC`
      );
      res.status(httpStatusCodes.OK).json({ status: "success", data: query.rows });
    } catch (error) {
      next(error);
    }
}
checkOtp = async(req,res,next)=>{
  try {
    const userId = req.params.userId;
    const query = await pool.query(`select * from  password_reset_otps where user_id=$1 and expires_at > NOW() order by created_at desc limit 1`,[userId])
    if(query.rowCount === 0){
      return res.status(httpStatusCodes.NOT_FOUND).json({status:"error",message:"OTP not found"})
    }
    return res.status(httpStatusCodes.OK).json({status:"success",data:true})
  } catch (error) {
    next(error)
  }
}
sendOtp = async(req,res,next)=>{
  try {
    const email = req.body.email;
    const userId = await pool.query(`select name,user_id from users where email=$1`,[email])
    if(userId.rowCount === 0){
      return res.status(httpStatusCodes.NOT_FOUND).json({status:"error",message:"User not found"})
    }
    const checkIfIAlreadySend = await pool.query(`select * from  password_reset_otps where user_id=$1 and expires_at > NOW() order by created_at desc limit 1`,[userId.rows[0].user_id])
    if(checkIfIAlreadySend.rowCount > 0){
      return res.status(httpStatusCodes.BAD_REQUEST).json({status:"error",message:"OTP already sent"})
    }//this otp code is 6 digits
const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const body = `
    Hello ${userId.rows[0].name}, 
You requested to reset your password. Your OTP code is ${otp}. It will expire in 10 minutes. If you did not request this, please ignore this email.
    `
    await pool.query(`insert into password_reset_otps(user_id,otp,expires_at) values($1,$2,NOW() + INTERVAL '10 minutes')`,[userId.rows[0].user_id,otp])
    await sendEmail(email,"Your OTP Code",body)
    return res.status(httpStatusCodes.OK).json({status:"success",message:"OTP sent to email"})
  } catch (error) {
    next(error)
  }
}
verifyOtp = async(req,res,next)=>{
  try {
    const {userid,otp} = req.body;
    
    const query = await pool.query(`select * from  password_reset_otps where user_id=$1 and otp=$2 and expires_at > NOW() order by created_at desc limit 1`,[userid,otp])
    if(query.rowCount === 0){
      return res.status(httpStatusCodes.BAD_REQUEST).json({status:"error",message:"Invalid OTP"})
    }
    return res.status(httpStatusCodes.OK).json({status:"success",data:true})
  } catch (error) {
    next(error)
  }
}
}

module.exports = new reserveController();

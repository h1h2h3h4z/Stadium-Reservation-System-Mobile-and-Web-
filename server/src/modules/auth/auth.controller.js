const pool = require("../../config/db");
const UserColumns = require("./auth.model");
const httpStatusCodes = require("../../errors/httpStatusCodes");
const BaseError = require("../../errors/BaseError");
const generateWebToken = require("../../utils/jwtHandeler");
const bcrypt = require("bcrypt");
const saltRounds = 10;
const fs = require("fs");
const CheckValidationToken = require("../../utils/jwtCheckValidation");
const sendVerificationEmail = require("../../utils/EmailVerification");
const verifyFirebaseToken = require("../../utils/VerifyToken");
const sendNotification = require("../../services/sendNotification");
const { getSettings } = require("../../services/settingsServices");
const generateRefreshWebToken = require("../../utils/jwtRefreshHandeler");
const crypto = require("crypto");
const path = require("path");

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

class Controller {
  async login(req, res, next) {
    try {
      await pool.query("BEGIN");

      // =========================
      // FIND USER
      // =========================
      const checkEmail = await pool.query(
        `SELECT * FROM users WHERE ${UserColumns.EMAIL} = $1`,
        [req.body.email],
      );

      if (checkEmail.rowCount === 0) {
        await pool.query("ROLLBACK");

        throw new BaseError(
          "Login Error",
          httpStatusCodes.NOT_FOUND,
          true,
          "Email not found!",
        );
      }

      const user = checkEmail.rows[0];

      // =========================
      // CHECK PASSWORD
      // =========================
      const passwordMatched = await bcrypt.compare(
        req.body.password,
        user.password,
      );

      if (!passwordMatched) {
        await pool.query("ROLLBACK");

        throw new BaseError(
          "Login Error",
          httpStatusCodes.NOT_FOUND,
          true,
          "Password Wrong!",
        );
      }

      // =========================
      // CHECK EMAIL VERIFIED
      // =========================
      if (!user.is_verified) {
        await pool.query("ROLLBACK");

        return res.status(httpStatusCodes.NOT_FOUND).send({
          status: "error",
          message: "Please verify your email to login",
        });
      }

      const userid = user.user_id;
      const email = user.email;
      const name = user.name;

      // =========================
      // GENERATE TOKENS
      // =========================
      const token = generateWebToken(
        { userid, email, name, role: user.role },
        "15m",
      );

      const refreshToken = generateRefreshWebToken(
        { userid, email, name, role: user.role },
        "1h",
      );

      // =========================
      // REVOKE OLD REFRESH TOKENS
      // =========================
      await pool.query(
        `UPDATE refresh_tokens
       SET revoked = true, revoked_at = NOW()
       WHERE user_id = $1 AND device_info = $2`,
        [userid, req.headers["user-agent"]],
      );

      const refreshTokenHash = hashToken(refreshToken);

      await pool.query(
        `INSERT INTO refresh_tokens 
       (user_id, token_hash, device_info, expires_at, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
        [
          userid,
          refreshTokenHash,
          req.headers["user-agent"],
          new Date(Date.now() + 1 * 60 * 60 * 1000),
        ],
      );

      // =========================
      // DAILY LOGIN POINTS LOGIC
      // =========================
      const lastLogin = user.last_login;

      const now = new Date();
      let givePoints = false;

      if (!lastLogin) {
        givePoints = true;
      } else {
        const last = new Date(lastLogin);

        const isDifferentDay =
          last.getFullYear() !== now.getFullYear() ||
          last.getMonth() !== now.getMonth() ||
          last.getDate() !== now.getDate();

        givePoints = isDifferentDay;
      }

      if (givePoints) {
        await pool.query(
          `UPDATE users 
         SET points_balance = points_balance + $1
         WHERE user_id = $2`,
          [2, userid],
        );
        await pool.query(
          "insert into points_transactions(user_id,points,type,reason,reference_id) values($1,$2,$3,$4,$5)",
          [userid, 2, "earn", "daily login", userid],
        );

        if (givePoints) {
          await sendNotification(
            userid,
            "Login Points",
            "You earned 2 points from daily login",
            "system",
            userid,
          );
        }
      }

      await pool.query("COMMIT");

      // =========================
      // RETURN RESPONSE
      // =========================
      return res
        .cookie("refreshToken", refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 60 * 60 * 1000,
        })
        .status(httpStatusCodes.OK)
        .send({
          status: "success",
          token,
          refreshToken,
        });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  }
  async refreshToken(req, res, next) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

      if (!refreshToken) {
        return res
          .status(401)
          .json({ status: "error", message: "No refresh token" });
      }

      await pool.query("BEGIN");

      const tokenHash = hashToken(refreshToken);

      const result = await pool.query(
        `SELECT * FROM refresh_tokens WHERE token_hash = $1`,
        [tokenHash],
      );

      if (result.rowCount === 0) {
        await pool.query("ROLLBACK");
        return res.status(401).json({
          status: "error",
          message: "Token not found",
        });
      }

      const storedToken = result.rows[0];

      if (storedToken.revoked) {
        await pool.query("ROLLBACK");
        return res.status(401).json({
          status: "error",
          message: "Token revoked",
        });
      }

      if (new Date(storedToken.expires_at) < new Date()) {
        await pool.query("ROLLBACK");
        return res.status(401).json({
          status: "error",
          message: "Refresh Token expired",
        });
      }

      const payload = CheckValidationToken(
        refreshToken,
        process.env.JWT_SECRET_REFRESH_KEY,
      );
      if (payload == null) {
        await pool.query("ROLLBACK");
        return res
          .status(401)
          .send({ status: "error", message: "Invalid Refresh Token" });
      }

      const user = payload;

      const newAccessToken = generateWebToken(
        {
          userid: user.userid,
          email: user.email,
          name: user.name,
          role: user.role,
        },
        "15m",
      );

      await pool.query("COMMIT");

      return res.status(200).json({
        status: "success",
        token: newAccessToken,
      });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  }

  async signup(req, res, next) {
    const file = req.file;
    const profileImagePath = file ? `/uploads/${file.filename}` : null;

    try {
      const { name, email, phone, password } = req.body;

      // ✅ 1. Validate required fields
      if (!name || !email || !phone || !password) {
        if (file && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }

        throw new BaseError(
          "Signup Error",
          httpStatusCodes.BAD_REQUEST,
          true,
          "Missing required fields",
        );
      }

      // ✅ 2. Check if email exists (safe query)
      const checkEmail = await pool.query(
        `SELECT 1 FROM users WHERE email = $1`,
        [email],
      );

      if (checkEmail.rowCount > 0) {
        if (file && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }

        throw new BaseError(
          "Signup Error",
          httpStatusCodes.BAD_REQUEST,
          true,
          "Email is already registered!",
        );
      }

      // ✅ 3. Hash password
      const hashPassword = await bcrypt.hash(password, saltRounds);

      // ✅ 4. Insert user
      try {
        await pool.query(
          `INSERT INTO users (name, email, phone, password, profile_image)
         VALUES ($1, $2, $3, $4, $5)`,
          [name, email, phone, hashPassword, profileImagePath],
        );

        // ✅ 5. Send verification email
        await sendVerificationEmail(email);

        return res.status(httpStatusCodes.OK).send({
          status: "success",
          message: "Account registered successfully. Verification email sent!",
        });
      } catch (error) {
        // 🔥 cleanup file if DB insert fails
        if (file && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }

        throw new BaseError(
          "Signup Error",
          httpStatusCodes.BAD_REQUEST,
          true,
          error.message,
        );
      }
    } catch (error) {
      next(error);
    }
  }
  
VerifyEmail = async (req, res, next) => {
  const { token } = req.params;
 
  try {
    const decoded = CheckValidationToken(token, process.env.JWT_SECRET_KEY);
 
    if (!decoded) {
      // Serve the error page
      return res
        .status(400)
        .sendFile(path.join(__dirname, "../views/error.html"));
    }
 
    await pool.query(
      `UPDATE users SET is_verified = true WHERE email = $1`,
      [decoded.email]
    );
 
    // Serve the success page
    return res
      .status(200)
      .sendFile(path.join(__dirname, "../views/success.html"));
 
  } catch (error) {
    next(error);
  }
};
  logout = async (req, res, next) => {
    try {
      const refreshToken = req.cookies.refreshToken;
      const hashrefreshToken = hashToken(refreshToken);
      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
      await pool.query("delete from refresh_tokens where token_hash=$1", [
        hashrefreshToken,
      ]);
      res.status(httpStatusCodes.OK).send({ status: "success" });
    } catch (error) {
      next(error);
    }
  };
  goolenewAccountLogin = async (req, res, next) => {
    try {
      await pool.query("BEGIN");

      const { name, email, phone } = req.body;

      // =========================
      // CREATE USER
      // =========================
      const newUser = await pool.query(
        `INSERT INTO users (name, email, phone, is_verified)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
        [name, email, phone, true],
      );

      const user = newUser.rows[0];

      const userId = user.user_id;

      // =========================
      // REFRESH TOKEN
      // =========================
      const refreshToken = generateRefreshWebToken(
        {
          userid: userId,
          email: user.email,
          name: user.name,
          role: user.role || "player",
        },
        "1h",
      );

      const refreshTokenHash = hashToken(refreshToken);

      await pool.query(
        `UPDATE refresh_tokens
       SET revoked = true, revoked_at = NOW()
       WHERE user_id = $1 AND device_info = $2`,
        [userId, req.headers["user-agent"]],
      );

      await pool.query(
        `INSERT INTO refresh_tokens
       (user_id, token_hash, device_info, expires_at, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
        [
          userId,
          refreshTokenHash,
          req.headers["user-agent"],
          new Date(Date.now() + 1 * 60 * 60 * 1000),
        ],
      );

      // =========================
      // ACCESS TOKEN
      // =========================
      const accessToken = generateWebToken(
        {
          userid: userId,
          email: user.email,
          name: user.name,
          role: user.role || "player",
        },
        "1m",
      );

      // =========================
      // DAILY LOGIN POINTS CHECK
      // =========================
      const lastLogin = user.last_login;

      const now = new Date();
      let givePoints = false;

      if (!lastLogin) {
        givePoints = true;
      } else {
        const last = new Date(lastLogin);

        const isDifferentDay =
          last.getFullYear() !== now.getFullYear() ||
          last.getMonth() !== now.getMonth() ||
          last.getDate() !== now.getDate();

        givePoints = isDifferentDay;
      }

      // =========================
      // GIVE POINTS
      // =========================
      if (givePoints) {
        await pool.query(
          `UPDATE users 
         SET points_balance = points_balance + $1
         WHERE user_id = $2`,
          [2, userId],
        );
        await pool.query(
          "insert into points_transactions(user_id,points,type,reason,reference_id) values($1,$2,$3,$4,$5)",
          [userId, 2, "earn", "daily login", userId],
        );
        await sendNotification(
          userId,
          "Login Points",
          "You earned 2 points from daily login",
          "system",
          userId,
        );
      }

      await pool.query("COMMIT");

      return res
        .cookie("refreshToken", refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 1 * 60 * 60 * 1000,
        })
        .status(httpStatusCodes.OK)
        .send({
          status: "success",
          token: accessToken,
          refreshToken,
        });
    } catch (err) {
      await pool.query("ROLLBACK");
      next(err);
    }
  };
  googleLogin = async (req, res, next) => {
    try {
      await pool.query("BEGIN");

      const { token } = req.body;
      console.log(token);

      const decoded = await verifyFirebaseToken(token);
      const email = decoded.email;

      // =========================
      // CHECK USER
      // =========================
      const checkUser = await pool.query(
        `SELECT * FROM users WHERE ${UserColumns.EMAIL} = $1`,
        [email],
      );

      // If user not found → ask for phone
      if (checkUser.rowCount === 0) {
        await pool.query("ROLLBACK");

        return res.status(200).send({
          status: "success",
          message: "Please enter phone number",
        });
      }

      const user = checkUser.rows[0];
      const userId = user.user_id;

      // =========================
      // VERIFY USER
      // =========================
      await pool.query(
        `UPDATE users SET is_verified = true WHERE user_id = $1`,
        [userId],
      );

      // =========================
      // DAILY LOGIN POINTS LOGIC
      // =========================
      const lastLogin = user.last_login;

      const now = new Date();
      let givePoints = false;

      if (!lastLogin) {
        givePoints = true;
      } else {
        const last = new Date(lastLogin);

        const isDifferentDay =
          last.getFullYear() !== now.getFullYear() ||
          last.getMonth() !== now.getMonth() ||
          last.getDate() !== now.getDate();

        givePoints = isDifferentDay;
      }

      if (givePoints) {
        await pool.query(
          `UPDATE users 
         SET points_balance = points_balance + $1
         WHERE user_id = $2`,
          [2, userId],
        );
        await pool.query(
          "insert into points_transactions(user_id,points,type,reason,reference_id) values($1,$2,$3,$4,$5)",
          [userId, 2, "earn", "daily login", userId],
        );

        await sendNotification(
          userId,
          "Login Points",
          "You earned 2 points from daily login",
          "system",
          userId,
        );
      }

      // =========================
      // TOKENS
      // =========================
      const accessToken = generateWebToken(
        {
          userid: userId,
          email: user.email,
          name: user.name || "Google User",
          role: user.role || "player",
        },
        "15m",
      );

      const refreshToken = generateRefreshWebToken(
        {
          userid: userId,
          email: user.email,
          name: user.name || "Google User",
          role: user.role || "player",
        },
        "1h",
      );

      const refreshTokenHash = hashToken(refreshToken);

      // revoke old sessions
      await pool.query(
        `UPDATE refresh_tokens
       SET revoked = true, revoked_at = NOW()
       WHERE user_id = $1 AND device_info = $2`,
        [userId, req.headers["user-agent"]],
      );

      // insert new refresh token
      await pool.query(
        `INSERT INTO refresh_tokens
       (user_id, token_hash, device_info, expires_at, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
        [
          userId,
          refreshTokenHash,
          req.headers["user-agent"],
          new Date(Date.now() + 1 * 60 * 60 * 1000),
        ],
      );

      await pool.query("COMMIT");

      return res
        .cookie("refreshToken", refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 1 * 60 * 60 * 1000,
        })
        .status(httpStatusCodes.OK)
        .send({
          status: "success",
          token: accessToken,
          refreshToken,
        });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  };
  getAllusers = async (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res
        .status(httpStatusCodes.BAD_REQUEST)
        .send({ status: "error", message: "Token required" });
    }
    const data = CheckValidationToken(token, process.env.JWT_SECRET_KEY);

    if (data != null) {
      const users = await pool.query(
        `SELECT * FROM users WHERE ${UserColumns.ROLE} != $1`,
        [data.role],
      );
      return res
        .status(httpStatusCodes.OK)
        .send({ status: "success", data: users.rows });
    }
    return res
      .status(httpStatusCodes.BAD_REQUEST)
      .send({ status: "error", message: "Token not Valid" });
  };
  saveTokenFirebaseUser = async (req, res, next) => {
    const { user_id, token, device_type } = req.body;
    try {
      // upsert (insert or update)
      await pool.query(
        `
      INSERT INTO user_fcm_tokens (user_id, token, device_type)
      VALUES ($1, $2, $3)
      ON CONFLICT (token)
      DO UPDATE SET user_id = EXCLUDED.user_id,
                    device_type = EXCLUDED.device_type
    `,
        [user_id, token, device_type],
      );

      return res.status(httpStatusCodes.OK).json({ message: "Token saved" });
    } catch (error) {
      next(error);
    }
  };
  removeTokenFirebase = async (req, res, next) => {
    try {
      const { user_id, token } = req.body;
      await pool.query(
        "delete from user_fcm_tokens where user_id=$1 and token=$2",
        [user_id, token],
      );
      return res.status(httpStatusCodes.OK).send({ status: "success" });
    } catch (error) {
      next(error);
    }
  };
  sendNotification = async (req, res, next) => {
    try {
      const { user_id, title, message, type, related_id } = req.body;
      if (
        user_id == "" ||
        title == "" ||
        message == "" ||
        type == "" ||
        related_id == ""
      ) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing parameters" });
      }
      const result = await sendNotification(
        user_id,
        title,
        message,
        type,
        related_id,
      );
      res
        .status(httpStatusCodes.OK)
        .send({ status: "success", message: result });
    } catch (error) {
      next(error);
    }
  };
  getNotifications = async (req, res, next) => {
    try {
      const { user_id } = req.params;
      const getnotifications = await pool.query(
        "select n.id , n.user_id,n.is_read,n.message,n.related_id,n.title,n.type,u.profile_image,u.name,n.created_at from notifications as n inner join users as u on n.user_id=u.user_id where n.user_id=$1",
        [user_id],
      );
      return res.status(httpStatusCodes.OK).send(getnotifications.rows);
    } catch (error) {
      next(error);
    }
  };
  markAsRead = async (req, res, next) => {
    try {
      const { notificationId } = req.params;
      const query = await pool.query(
        "update notifications set is_read=true where id=$1",
        [notificationId],
      );
      return res.status(httpStatusCodes.OK).send({ status: "success" });
    } catch (error) {
      next(error);
    }
  };
  deleteNotification = async (req, res, next) => {
    try {
      const { notificationId } = req.params;
      const query = await pool.query("delete from notifications where id=$1", [
        notificationId,
      ]);
      return res.status(httpStatusCodes.OK).send({ status: "success" });
    } catch (error) {
      next(error);
    }
  };
  markTypeAsRead = async (req, res, next) => {
    try {
      const { type, user_id } = req.body;
      if (type === "all") {
        const q1 = await pool.query(
          "UPDATE notifications SET is_read = true WHERE user_id = $1",
          [user_id],
        );
        return res.status(httpStatusCodes.OK).send({ status: "success" });
      }
      const query = await pool.query(
        "UPDATE notifications SET is_read = true WHERE user_id = $1 AND type = $2",
        [user_id, type],
      );
      return res.status(httpStatusCodes.OK).send({ status: "success" });
    } catch (error) {
      next(error);
    }
  };
  getUserById = async (req, res, next) => {
    try {
      const { id } = req.params;

      const result = await pool.query(
        `SELECT 
    u.name,
    u.email,
    u.phone,
    u.role,
    u.points_balance,
    u.profile_image,
    u.last_login,
    u.created_at,

    -- ✅ Booking count
    (
        SELECT COUNT(*) 
        FROM bookings b 
        WHERE b.user_id = u.user_id
    ) AS bookingcount,

    -- ✅ Level (based on bookings)
    (
        SELECT 
            CASE 
                WHEN COUNT(b.id) < 5 THEN 'Beginner'
                WHEN COUNT(b.id) < 15 THEN 'Amateur'
                ELSE 'Pro'
            END
        FROM bookings b
        WHERE b.user_id = u.user_id
    ) AS level,

    -- ✅ Favorites stadiums
    COALESCE(
        (
            SELECT JSONB_AGG(
                DISTINCT JSONB_BUILD_OBJECT(
                    'id', s.id,
                    'name', s.name,
                    'image', im.image_url,
                    'rating', s.rating,
                    'location', s.location
                )
            )
            FROM favorites f
            JOIN stadiums s ON s.id = f.stadium_id
            LEFT JOIN LATERAL (
                SELECT image_url 
                FROM stadium_images 
                WHERE stadium_id = s.id 
                LIMIT 1
            ) im ON true
            WHERE f.user_id = u.user_id
        ),
        '[]'::jsonb
    ) AS favoriteStadiums

FROM users u
WHERE u.user_id = $1;`,
        [id],
      );

      if (result.rows.length === 0) {
        return res.status(404).send({
          status: "error",
          message: "User not found",
        });
      }

      return res.status(200).send(result.rows[0]);
    } catch (error) {
      next(error);
    }
  };
  getSettings = async (req, res, next) => {
    try {
      const token = req.headers.authorization?.split(" ")[1];
      if (!token) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "Token required" });
      }
      const data = CheckValidationToken(token, process.env.JWT_SECRET_KEY);

      if (!data) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "Token not Valid" });
      }
      const settings = await getSettings();
      return res.status(httpStatusCodes.OK).send(settings);
    } catch (error) {
      next(error);
    }
  };
  setLastLogin = async (req, res, next) => {
    try {
      const { userid } = req.params;
      if (!userid) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing parameters" });
      }
      await pool.query("update users set last_login = now() where user_id=$1", [
        userid,
      ]);
      return res
        .status(httpStatusCodes.OK)
        .send({ status: "success", message: "updated" });
    } catch (error) {
      next(error);
    }
  };
  getDashboardAdminData = async(req,res,next)=>{
    try {
      const {adminId} = req.params
      if(!adminId){
        return res.status(httpStatusCodes.BAD_REQUEST).send({status:"error",message:"missing parameters"})
      }
      const query =await pool.query(`
      SELECT json_build_object(

  'stats', json_build_object(

    'today_bookings',
      (SELECT COUNT(*)
       FROM bookings b
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE b.booking_date = CURRENT_DATE
         AND s.admin_id = $1),

    'pending_reservations',
      (SELECT COUNT(*)
       FROM bookings b
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE b.status = 'verified'
         AND s.admin_id = $1),

    'pending_payments',
      (SELECT COUNT(*)
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE p.status = 'pending'
         AND s.admin_id = $1),

    'revenue_today',
      (SELECT COALESCE(SUM(p.admin_amount), 0)
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE b.booking_date = CURRENT_DATE
         AND s.admin_id = $1),

    'total_customers',
      (SELECT COUNT(DISTINCT b.user_id)
       FROM bookings b
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE s.admin_id = $1),

    'unread_notifications',
      (SELECT COUNT(*)
       FROM notifications n
       WHERE n.user_id = $1
         AND n.is_read = false)
  ),

  'recent_bookings',
    (SELECT json_agg(
        json_build_object(
          'id', b.id,
          'customer_name', u.name,
          'stadium_name', s.name,
          'date', b.booking_date,
          'time', CONCAT(t.start_time, ' - ', t.end_time),
          'status', b.status,
          'payment_status', COALESCE(p.status, 'unpaid')
        )
        ORDER BY b.booking_date DESC
    )
    FROM bookings b
    JOIN stadiums s ON s.id = b.stadium_id
    LEFT JOIN users u ON u.user_id = b.user_id
    LEFT JOIN payments p ON p.booking_id = b.id
    LEFT JOIN time_slots t ON t.id = b.slot_id
    WHERE s.admin_id = $1
    ),

  'pending_payments',
    (SELECT json_agg(
        json_build_object(
          'booking_id', b.id,
          'customer_name', u.name,
          'stadium_name', s.name,
          'amount', p.admin_amount,
          'payment_method', p.method,
          'created_at', p.created_at
        )
        ORDER BY p.created_at DESC
    )
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    JOIN stadiums s ON s.id = b.stadium_id
    LEFT JOIN users u ON u.user_id = b.user_id
    WHERE p.status = 'pending'
      AND s.admin_id = $1
    ),

  'notifications_preview',
    (SELECT json_agg(
        json_build_object(
          'id', n.id,
          'title', n.title,
          'message', n.message,
          'type', n.type,
          'is_read', n.is_read
        )
        ORDER BY n.created_at DESC
    )
    FROM notifications n
    WHERE n.user_id = $1
    ),

  'today_schedule',
    (SELECT json_agg(
        json_build_object(
          'booking_id', b.id,
          'stadium_name', s.name,
          'time', CONCAT(t.start_time, ' - ', t.end_time),

          'status',
            CASE
              WHEN t.end_time < CURRENT_TIME THEN 'ended'
              WHEN t.start_time <= CURRENT_TIME AND t.end_time >= CURRENT_TIME THEN 'playing now'
              ELSE 'upcoming'
            END
        )
    )
    FROM bookings b
    JOIN stadiums s ON s.id = b.stadium_id
    LEFT JOIN time_slots t ON t.id = b.slot_id
    WHERE b.booking_date = CURRENT_DATE
      AND s.admin_id = $1
    )

) AS data;
      `,[adminId])
      return res.status(httpStatusCodes.OK).send({status:"success",data : {...query.rows}})
    } catch (error) {
      next(error)
    }
  }
  getAllUsersAdmin = async(req,res,next)=>{
    try {
      const users = await pool.query(`SELECT
    u.user_id,
    u.name,
    u.email,
    u.phone,
    u.role,
    u.points_balance,
    u.profile_image,

    COALESCE(s.id, 0) AS stadium_id,
    COALESCE(s.name, 'No Stadium') AS stadium_name,
    COALESCE(s.description, 'No Description') AS stadium_description,
    COALESCE(s.location, 'No Location') AS stadium_location,
    COALESCE(s.price_per_hour, 0) AS price_per_hour,
    COALESCE(s.rating, 0) AS rating,
    COALESCE(s.is_active, false) AS is_active

FROM users u
LEFT JOIN stadiums s
    ON u.user_id = s.admin_id;`)
      return res.status(httpStatusCodes.OK).send({status:"success",data:users.rows})
    } catch (error) {
      next(error)
    }
}

getSystemSettings = async(req,res,next)=>{
  try {
    const settings = await pool.query(`SELECT * FROM system_settings`);
    if(settings.rowCount === 0){
      return res.status(httpStatusCodes.NOT_FOUND).send({status:"error",message:"Settings not found"})
    }
    return res.status(httpStatusCodes.OK).send({status:"success",data:settings.rows})
  } catch (error) {
    next(error)
  }
}
updateSystemSettings = async(req,res,next)=>{
  try {
    const {id,value} = req.body;
    if(!id || !value){
      return res.status(httpStatusCodes.BAD_REQUEST).send({status:"error",message:"missing parameters"})
    }
    const result = await pool.query(`UPDATE system_settings SET value=$1 WHERE id=$2`,[value,id]);
    if(result.rowCount === 0){
      return res.status(httpStatusCodes.NOT_FOUND).send({status:"error",message:"Setting not found"})
    }
    return res.status(httpStatusCodes.OK).send({status:"success",message:"Setting updated"})
  } catch (error) {
    next(error)
  }
}
changePassword = async(req,res,next)=>{
  try {
    const {userid,new_password} = req.body;
    if(!userid || !new_password){
      return res.status(httpStatusCodes.BAD_REQUEST).send({status:"error",message:"missing parameters"})
    }
    const hashPassword = await bcrypt.hash(new_password, saltRounds);
    const result = await pool.query(`UPDATE users SET password=$1 WHERE user_id=$2`,[hashPassword,userid]);
    if(result.rowCount === 0){
      return res.status(httpStatusCodes.NOT_FOUND).send({status:"error",message:"User not found"})
    }
    return res.status(httpStatusCodes.OK).send({status:"success",message:"Password changed"})
  } catch (error) {
    next(error)
  }
}
updateProfile = async(req,res,next)=>{
  try {
    
    const {userid} = req.params;
    const {name,phone} = req.body;
    const file = req.file;
    const profileImagePath = file ? `uploads/profileImages/${file.filename}` : null;
    if(!userid || !name || !phone){
      if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return res.status(httpStatusCodes.BAD_REQUEST).send({status:"error",message:"missing parameters"})
    }
    const user = await pool.query(`SELECT profile_image FROM users WHERE user_id=$1`,[userid]);
    if(user.rowCount === 0){
      if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return res.status(httpStatusCodes.NOT_FOUND).send({status:"error",message:"User not found"})
    }
    const oldImage = user.rows[0].profile_image;
    const result = await pool.query(`UPDATE users SET name=$1, phone=$2, profile_image=COALESCE($3, profile_image) WHERE user_id=$4`,[name,phone,profileImagePath,userid]);
    if(result.rowCount === 0){
      if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return res.status(httpStatusCodes.NOT_FOUND).send({status:"error",message:"User not found"})
    }
    if(profileImagePath && oldImage){
      const oldImagePath = `.${oldImage}`;
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }



    console.log(oldImage,profileImagePath);
    
    return res.status(httpStatusCodes.OK).send({status:"success",message:"Profile updated"})
  } catch (error) {
    next(error)
  }
}
}
module.exports = Controller;

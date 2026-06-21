const pool = require("../../config/db");
const fs = require("fs");
const httpStatusCodes = require("../../errors/httpStatusCodes");
const { getSettings } = require("../../services/settingsServices");
const sendNotification = require("../../services/sendNotification");
class stadiumController {
  addStadium = async (req, res, next) => {
    const files = req.files;

    try {
      const {
        stadiumname,
        description,
        location,
        latitude,
        longitude,
        priceperhour,
        isactive,
        admin_id,
        selecteddays,
        rating,
        capacity
      } = req.body;

      const imagePaths = files?.map((file) => file.path) || [];

      await pool.query("BEGIN");

      const result = await pool.query(
        `INSERT INTO stadiums 
        (name, description, location, latitude, longitude, price_per_hour,rating, is_active, admin_id,capacity)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        RETURNING *`,
        [
          stadiumname,
          description,
          location,
          latitude,
          longitude,
          priceperhour,
          rating,
          isactive || true,
          admin_id,
          capacity
        ],
      );

      const stadiumId = result.rows[0].id;

      // ✅ Save images
      for (let path of imagePaths) {
        await pool.query(
          `INSERT INTO stadium_images (stadium_id, image_url)
           VALUES ($1, $2)`,
          [stadiumId, path],
        );
      }

      // ✅ Save availability (FIXED 🔥)
      if (selecteddays) {
        const days = JSON.parse(selecteddays); // 👈 important if sent as string
        const formatTime = (t) => {
          // convert "10 AM" → "10:00:00"
          const [time, modifier] = t.split(" ");

          let [hours, minutes] = time.split(":");
          if (!minutes) minutes = "00";

          if (modifier === "PM" && hours !== "12") {
            hours = String(Number(hours) + 12);
          }
          if (modifier === "AM" && hours === "12") {
            hours = "00";
          }

          return `${hours.padStart(2, "0")}:${minutes}:00`;
        };
        for (let element of days) {
          await pool.query(
            `INSERT INTO stadium_availability 
            (stadium_id, day_of_week, open_time, close_time)
            VALUES ($1, $2, $3, $4)`,
            [
              stadiumId,
              element.day,
              formatTime(element.open),
              formatTime(element.close), // ⚠️ fixed name
            ],
          );
        }
      }
      await pool.query("update users set role='admin' where user_id=$1", [
        admin_id,
      ]);
      await pool.query("COMMIT");

      res.status(httpStatusCodes.OK).json({
        status: "success",
        data: result.rows[0],
      });
    } catch (error) {
      await pool.query("ROLLBACK");

      // delete uploaded files
      if (files && Array.isArray(files)) {
        files.forEach((file) => {
          if (fs.existsSync(file.path)) {
            fs.unlink(file.path, (err) => {
              if (err) console.log("Error deleting file:", err);
            });
          }
        });
      }

      next(error);
    }
  };
  getAllStadiums = async (req, res, next) => {
  try {
    console.log(res.cookies);

    const settings = await getSettings();

    const getStadiums = await pool.query(`
      SELECT 
        s.id,
        s.name,
        s.description,
        s.capacity,
        s.location,
        s.latitude,
        s.longitude,
        s.price_per_hour,
        s.rating,
        s.is_active,
        u.phone AS admin_phone_number,

        -- FEATURES
        COALESCE(
          JSONB_AGG(
            DISTINCT JSONB_BUILD_OBJECT(
              'id', f.id,
              'name', f.name,
              'icon', f.icon
            )
          ) FILTER (WHERE f.id IS NOT NULL),
          '[]'::jsonb
        ) AS features,

        -- IMAGES
        COALESCE(
          JSONB_AGG(
            DISTINCT si.image_url
          ) FILTER (WHERE si.image_url IS NOT NULL),
          '[]'::jsonb
        ) AS images,

        -- AVAILABILITY
        COALESCE(
          JSONB_AGG(
            DISTINCT JSONB_BUILD_OBJECT(
              'day', sa.day_of_week,
              'openTime', sa.open_time,
              'closeTime', sa.close_time
            )
          ) FILTER (WHERE sa.id IS NOT NULL),
          '[]'::jsonb
        ) AS availability,

        -- DISCOUNTS (NEW)
        COALESCE(
          JSONB_AGG(
            DISTINCT JSONB_BUILD_OBJECT(
              'id', sd.id,
              'name', sd.name,
              'day_of_week', sd.day_of_week,
              'startTime', sd.start_time,
              'endTime', sd.end_time,
              'discountPercent', sd.discount_percent,
              'isActive', sd.is_active
            )
          ) FILTER (WHERE sd.id IS NOT NULL),
          '[]'::jsonb
        ) AS discounts

      FROM stadiums s

      LEFT JOIN stadium_images si 
        ON s.id = si.stadium_id

      LEFT JOIN stadium_availability sa 
        ON s.id = sa.stadium_id

      LEFT JOIN users u 
        ON s.admin_id = u.user_id

      LEFT JOIN stadium_features sf 
        ON s.id = sf.stadium_id

      LEFT JOIN features f 
        ON f.id = sf.feature_id

      -- DISCOUNTS JOIN
      LEFT JOIN stadium_discounts sd 
        ON s.id = sd.stadium_id

      GROUP BY 
        s.id,
        u.phone
    `);

    res.status(httpStatusCodes.OK).send(getStadiums.rows);
  } catch (error) {
    next(error);
  }
};
  getStadium = async (req, res, next) => {
    try {
      const { stadiumid } = req.params;
      const getStadium = await pool.query(
        "SELECT s.id,s.name,s.description,s.capacity,s.location,s.latitude,s.longitude,s.price_per_hour,s.rating,s.is_active,u.phone AS admin_phone_number,COALESCE(JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT('id', f.id,'name', f.name,'icon', f.icon)) FILTER (WHERE f.id IS NOT NULL),'[]'::jsonb) AS features,COALESCE(JSONB_AGG(DISTINCT si.image_url)FILTER (WHERE si.image_url IS NOT NULL),'[]'::jsonb) AS images,COALESCE(JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT('day', sa.day_of_week,'openTime', sa.open_time,'closeTime', sa.close_time)) FILTER (WHERE sa.id IS NOT NULL),'[]'::jsonb) AS availability FROM stadiums s LEFT JOIN stadium_images si ON s.id = si.stadium_id LEFT JOIN stadium_availability sa ON s.id = sa.stadium_id LEFT JOIN users u ON s.admin_id = u.user_id LEFT JOIN stadium_features sf ON s.id = sf.stadium_id LEFT JOIN features f ON f.id = sf.feature_id where s.id = $1 GROUP BY s.id, u.phone ",
        [stadiumid],
      );
      res.status(httpStatusCodes.OK).send(getStadium.rows);
    } catch (error) {
      next(error);
    }
  };
  getFeatures = async (req, res, next) => {
    try {
      const query = await pool.query("select id,name from features");
      res.status(httpStatusCodes.OK).send(query.rows);
    } catch (error) {
      next(error);
    }
  };
  getTimeSlots = async (req, res, next) => {
    try {
      const TimeSlots = await pool.query(
        "select user_id , stadium_id ,TO_CHAR(booking_date, 'YYYY-MM-DD') AS booking_date, total_price , status , start_time , end_time from bookings inner join time_slots on time_slots.id = bookings.slot_id where bookings.status !=$1 ",
        ["expired"],
      );
      res.status(httpStatusCodes.OK).send(TimeSlots.rows);
    } catch (err) {
      next(err);
    }
  };
  toogleFavorites = async (req, res, next) => {
    try {
      const { user_id, stadium_id } = req.body;

      // check if already exists
      const check = await pool.query(
        "SELECT * FROM favorites WHERE user_id = $1 AND stadium_id = $2",
        [user_id, stadium_id],
      );

      if (check.rows.length > 0) {
        // remove favorite
        await pool.query(
          "DELETE FROM favorites WHERE user_id = $1 AND stadium_id = $2",
          [user_id, stadium_id],
        );

        return res.status(200).send({
          status: "removed",
          message: "Removed from favorites",
        });
      } else {
        // add favorite
        await pool.query(
          `INSERT INTO favorites (user_id, stadium_id)
         VALUES ($1, $2)`,
          [user_id, stadium_id],
        );

        return res.status(200).send({
          status: "added",
          message: "Added to favorites",
        });
      }
    } catch (error) {
      next(error);
    }
  };
  checkIsFavorite = async (req, res, next) => {
    try {
      const { user_id, stadium_id } = req.query;

      const result = await pool.query(
        `SELECT 1 FROM favorites
       WHERE user_id = $1 AND stadium_id = $2`,
        [user_id, stadium_id],
      );

      res.status(200).send({
        isFavorite: result.rows.length > 0,
      });
    } catch (error) {
      next(error);
    }
  };
  getFavorites = async (req, res, next) => {
    try {
      const { user_id } = req.params;

      const result = await pool.query(
        `SELECT s.*
       FROM favorites f
       JOIN stadiums s ON s.id = f.stadium_id
       WHERE f.user_id = $1`,
        [user_id],
      );

      res.status(200).send(result.rows);
    } catch (error) {
      next(error);
    }
  };

  getAdminStadium = async (req, res, next) => {
    try {
      const { adminId } = req.params;
      if (!adminId) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing admin Id" });
      }
      const query = await pool.query(
        `SELECT 
    s.id,
    s.name,
    s.location,
    s.price_per_hour,
    s.description,
    s.capacity,
    s.rating,
    s.is_active,
    s.longitude,
    s.latitude,

    COALESCE(b.total_bookings, 0) AS totalBookings,
    COALESCE(b.bookings_today, 0) AS bookingsToday,
    COALESCE(p.revenue, 0) AS revenue,

    COALESCE(i.images, '[]') AS images,
    COALESCE(a.availability, '[]') AS availability,
    COALESCE(sf.stadiumFeatures, '[]') AS stadiumFeatures,
    COALESCE(d.discounts, '[]') AS discounts

FROM stadiums s

-- bookings
LEFT JOIN (
    SELECT
        stadium_id,
        COUNT(*) AS total_bookings,
        COUNT(*) FILTER (
            WHERE booking_date >= CURRENT_DATE
              AND booking_date < CURRENT_DATE + INTERVAL '1 day'
        ) AS bookings_today
    FROM bookings
    GROUP BY stadium_id
) b ON s.id = b.stadium_id

-- revenue
LEFT JOIN (
    SELECT
        b.stadium_id,
        COALESCE(SUM(p.admin_amount), 0) AS revenue
    FROM payments p
    INNER JOIN bookings b
        ON b.id = p.booking_id
    GROUP BY b.stadium_id
) p ON s.id = p.stadium_id

-- images
LEFT JOIN (
    SELECT
        stadium_id,
        JSON_AGG(image_url) AS images
    FROM stadium_images
    GROUP BY stadium_id
) i ON s.id = i.stadium_id

-- availability
LEFT JOIN (
    SELECT
        stadium_id,
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'day', day_of_week,
                'openTime', open_time,
                'closeTime', close_time
            )
        ) AS availability
    FROM stadium_availability
    GROUP BY stadium_id
) a ON s.id = a.stadium_id

-- features
LEFT JOIN (
    SELECT
        sf.stadium_id,
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'name', f.name,
                'icon', f.icon
            )
        ) AS stadiumFeatures
    FROM stadium_features sf
    INNER JOIN features f
        ON sf.feature_id = f.id
    GROUP BY sf.stadium_id
) sf ON sf.stadium_id = s.id

-- discounts
LEFT JOIN (
    SELECT
        stadium_id,
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'id', id,
                'name', name,
                'dayOfWeek', day_of_week,
                'startTime', start_time,
                'endTime', end_time,
                'discountPercent', discount_percent,
                'isActive', is_active
            )
        ) AS discounts
    FROM stadium_discounts
    GROUP BY stadium_id
) d ON d.stadium_id = s.id

WHERE s.admin_id = $1;`,
        [adminId],
      );
      res.status(httpStatusCodes.OK).json(query.rows[0]);
    } catch (error) {
      next(error);
    }
  };
  editStadiumTimes = async (req, res, next) => {
    try {
      const { stadiumId } = req.params;
      const dataTimes = req.body;

      if (!stadiumId || !dataTimes) {
        return res.status(400).send({
          status: "error",
          message: "missing parameters",
        });
      }

      const days = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ];

      await pool.query("BEGIN");

      // CHECK FUTURE BOOKINGS
      const bookings = await pool.query(
        `
      SELECT booking_date
      FROM bookings
      WHERE booking_date > CURRENT_DATE
        AND stadium_id = $1
      `,
        [stadiumId],
      );

      for (const booking of bookings.rows) {
        const bookingDay = new Date(booking.booking_date).toLocaleDateString(
          "en-US",
          {
            weekday: "long",
          },
        );

        if (dataTimes[bookingDay]?.closed) {
          await pool.query("ROLLBACK");

          return res.status(400).send({
            status: "error",
            message: `You cannot close ${bookingDay} because future bookings exist.`,
          });
        }
      }

      // EXISTING DAYS
      const oldData = await pool.query(
        `
      SELECT day_of_week
      FROM stadium_availability
      WHERE stadium_id = $1
      `,
        [stadiumId],
      );

      const oldDaysMap = {};

      oldData.rows.forEach((row) => {
        oldDaysMap[row.day_of_week] = true;
      });

      // PROCESS ALL DAYS
      for (const day of days) {
        const slot = dataTimes[day];

        if (!slot) continue;

        if (slot.closed) {
          await pool.query(
            `
          DELETE FROM stadium_availability
          WHERE stadium_id = $1
            AND day_of_week = $2
          `,
            [stadiumId, day],
          );

          continue;
        }

        if (oldDaysMap[day]) {
          await pool.query(
            `
          UPDATE stadium_availability
          SET open_time = $1,
              close_time = $2
          WHERE stadium_id = $3
            AND day_of_week = $4
          `,
            [slot.openTime, slot.closeTime, stadiumId, day],
          );
        } else {
          await pool.query(
            `
          INSERT INTO stadium_availability
          (stadium_id, day_of_week, open_time, close_time)
          VALUES ($1, $2, $3, $4)
          `,
            [stadiumId, day, slot.openTime, slot.closeTime],
          );
        }
      }

      await pool.query("COMMIT");

      return res.status(200).send({
        status: "success",
        message: "Updated successfully",
      });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  };
  editFeatures = async (req, res, next) => {
    try {
      await pool.query("BEGIN");

      const newFeatures = req.body; // [1,3,5]
      const { stadiumId } = req.params;

      if (!stadiumId || !Array.isArray(newFeatures)) {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "Invalid data",
        });
      }

      // ✅ Get old feature IDs
      const featuresQuery = await pool.query(
        `
      SELECT feature_id
      FROM stadium_features
      WHERE stadium_id = $1
      `,
        [stadiumId],
      );

      const oldFeatures = featuresQuery.rows.map((row) => row.feature_id);

      // ✅ Find removed features
      const dataRemoveEntries = oldFeatures.filter(
        (oldId) => !newFeatures.includes(oldId),
      );

      // ✅ Find added features
      const dataAddEntries = newFeatures.filter(
        (newId) => !oldFeatures.includes(newId),
      );

      // ✅ Remove old
      for (const removeId of dataRemoveEntries) {
        await pool.query(
          `
        DELETE FROM stadium_features
        WHERE stadium_id = $1 AND feature_id = $2
        `,
          [stadiumId, removeId],
        );
      }

      // ✅ Add new
      for (const addId of dataAddEntries) {
        await pool.query(
          `
        INSERT INTO stadium_features (stadium_id, feature_id)
        VALUES ($1, $2)
        `,
          [stadiumId, addId],
        );
      }

      await pool.query("COMMIT");

      return res.status(httpStatusCodes.OK).send({
        status: "success",
        message: "Features updated successfully",
        added: dataAddEntries,
        removed: dataRemoveEntries,
      });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  };
  editStadium = async (req, res, next) => {
    const files = req.files || [];

    try {
      const { stadiumId } = req.params;
      const stadiumData = req.body;

      // 🔥 Safe parsing
      const parsedPlace = JSON.parse(stadiumData.place || "{}");
      const oldImages = stadiumData.existingImages
        ? JSON.parse(stadiumData.existingImages)
        : [];

      const imagePaths = files.map((file) => file.path);

      const isActive = stadiumData.is_active === "true";

      await pool.query("BEGIN");

      // 🔥 Check bookings before deactivation
      if (!isActive) {
        const checkBookings = await pool.query(
          `SELECT *
FROM bookings b
LEFT JOIN time_slots t ON t.id = b.slot_id
WHERE b.stadium_id = $1
AND (
    b.booking_date > CURRENT_DATE
    OR (
        b.booking_date = CURRENT_DATE
        AND t.start_time > CURRENT_TIME
    )
);`,
          [stadiumId],
        );

        if (checkBookings.rowCount > 0) {
          await pool.query("ROLLBACK");
          if (req.files?.length) {
            for (const file of req.files) {
              try {
                await fs.promises.unlink(file.path);
              } catch (err) {
                console.log("Cleanup error:", err.message);
              }
            }
          }
          return res.status(httpStatusCodes.BAD_REQUEST).send({
            status: "error",
            message: "You cannot deactivate the stadium due to future bookings",
          });
        }
      }

      // 🔥 Get old images from DB
      const selectOldPhotos = await pool.query(
        "SELECT image_url FROM stadium_images WHERE stadium_id = $1",
        [stadiumId],
      );

      const dbImages = selectOldPhotos.rows.map((row) => row.image_url);

      // 🔥 Delete removed images
      for (const image of dbImages) {
        if (!oldImages.includes(image)) {
          try {
            await fs.promises.unlink(image);
          } catch (err) {
            console.log("File delete error:", err.message);
          }

          await pool.query(
            `DELETE FROM stadium_images
           WHERE stadium_id = $1 AND image_url = $2`,
            [stadiumId, image],
          );
        }
      }

      // 🔥 Insert new images
      if (imagePaths.length > 0) {
        for (const path of imagePaths) {
          await pool.query(
            `INSERT INTO stadium_images (stadium_id, image_url)
           VALUES ($1, $2)`,
            [stadiumId, path],
          );
        }
      }

      // 🔥 Update stadium
      await pool.query(
        `UPDATE stadiums
       SET name = $1,
           description = $2,
           location = $3,
           latitude = $4,
           longitude = $5,
           price_per_hour = $6,
           rating = $7,
           is_active = $8,
           capacity = $9
       WHERE id = $10`,
        [
          stadiumData.name,
          stadiumData.description,
          stadiumData.location,
          parsedPlace.lat,
          parsedPlace.lng,
          Number(stadiumData.price_per_hour),
          Number(stadiumData.rating),
          isActive,
          Number(stadiumData.capacity),
          stadiumId,
        ],
      );

      await pool.query("COMMIT");

      return res.status(httpStatusCodes.OK).send({
        status: "success",
        message: "Stadium updated successfully!",
      });
    } catch (error) {
      await pool.query("ROLLBACK");

      // 🔥 cleanup uploaded files on error
      if (req.files?.length) {
        for (const file of req.files) {
          try {
            await fs.promises.unlink(file.path);
          } catch (err) {
            console.log("Cleanup error:", err.message);
          }
        }
      }

      next(error);
    }
  };
  enableDisableStadium = async (req, res, next) => {
    try {
      const { stadiumId } = req.params;
      const { isActive } = req.body;
      if (!isActive) {
        const checkBookings = await pool.query(
          `SELECT *
FROM bookings b
LEFT JOIN time_slots t ON t.id = b.slot_id
WHERE b.stadium_id = $1
AND (
    b.booking_date > CURRENT_DATE
    OR (
        b.booking_date = CURRENT_DATE
        AND t.start_time > CURRENT_TIME
    )
);`,
          [stadiumId],
        );

        if (checkBookings.rowCount > 0) {
          await pool.query("ROLLBACK");
          return res.status(httpStatusCodes.BAD_REQUEST).send({
            status: "error",
            message: "You cannot deactivate the stadium due to future bookings",
          });
        }
      }
      await pool.query("update stadiums set is_active=$1 where id=$2", [
        isActive,
        stadiumId,
      ]);
      const message = isActive
        ? "Activate successfully"
        : "Deactivate successfully";
      res
        .status(httpStatusCodes.OK)
        .send({ status: "success", message: message });
    } catch (error) {
      next(error);
    }
  };
  getAdminBookings = async (req, res, next) => {
    try {
      const { adminId } = req.params;
      const query = await pool.query(
        `SELECT 
    b.id AS reservation_id,

    json_build_object(
        'user_id', u.user_id,
        'full_name', u.name,
        'phone', u.phone,
        'email', u.email,
        'image',u.profile_image
    ) AS user,

json_build_object(
    'stadium_id', st.id,
    'name', st.name,
    'location', st.location,
    'owner_id', st.admin_id,
    'availability', (
        SELECT json_agg(
            json_build_object(
                'day_of_week', sta.day_of_week,
                'open_time', sta.open_time,
                'close_time', sta.close_time
            )
        )
        FROM stadium_availability sta
        WHERE sta.stadium_id = st.id
    )
) AS stadium,

    json_build_object(
        'date', b.booking_date,
        'day_of_week', TRIM(TO_CHAR(b.booking_date, 'Day')),
        'start_time', ts.start_time,
        'end_time', ts.end_time,
        'duration_minutes', 
            (EXTRACT(EPOCH FROM (ts.end_time - ts.start_time)) / 60)::int,
        'players_count', st.capacity
    ) AS reservation_details,

    json_build_object(
        'price_per_hour', st.price_per_hour,
        'total_price', b.total_price,
        'currency', 'USD',
        'discount', COALESCE(p.points_discount, 0),
        'final_price', b.final_price
    ) AS pricing,

    json_build_object(
        'reservation_status', b.status,
        'rejection_reason', b.rejection_reason
    ) AS status,

    json_build_object(
        'payment_method', p.method,
        'payment_status', p.status
    ) AS payment,

    json_build_object(
        'proof_id', pr.id,
        'image_url', pr.image_url,
        'message', pr.note,
        'status', COALESCE(pr.status, 'not_submitted'),
        'reviewed_at', b.updated_at
    ) AS payment_proof,

    json_build_object(
        'created_at', b.created_at,
        'updated_at', b.updated_at
    ) AS meta

FROM bookings b
LEFT JOIN users u ON u.user_id = b.user_id
LEFT JOIN stadiums st ON st.id = b.stadium_id
LEFT JOIN time_slots ts ON ts.id = b.slot_id
LEFT JOIN payments p ON p.booking_id = b.id
LEFT JOIN payment_proofs pr ON pr.payment_id = p.id
WHERE st.admin_id = $1;`,
        [adminId],
      );
      res
        .status(httpStatusCodes.OK)
        .send({ status: "success", data: query.rows });
    } catch (error) {
      next(error);
    }
  };
  getAllBookings  = async (req, res, next) => {
    try {
      const query = await pool.query(
        `SELECT 
    b.id AS reservation_id,

    json_build_object(
        'user_id', u.user_id,
        'full_name', u.name,
        'phone', u.phone,
        'email', u.email,
        'image',u.profile_image
    ) AS user,

json_build_object(
    'stadium_id', st.id,
    'name', st.name,
    'location', st.location,
    'owner_id', st.admin_id,
    'availability', (
        SELECT json_agg(
            json_build_object(
                'day_of_week', sta.day_of_week,
                'open_time', sta.open_time,
                'close_time', sta.close_time
            )
        )
        FROM stadium_availability sta
        WHERE sta.stadium_id = st.id
    )
) AS stadium,

    json_build_object(
        'date', b.booking_date,
        'day_of_week', TRIM(TO_CHAR(b.booking_date, 'Day')),
        'start_time', ts.start_time,
        'end_time', ts.end_time,
        'duration_minutes', 
            (EXTRACT(EPOCH FROM (ts.end_time - ts.start_time)) / 60)::int,
        'players_count', st.capacity
    ) AS reservation_details,

    json_build_object(
        'price_per_hour', st.price_per_hour,
        'total_price', b.total_price,
        'currency', 'USD',
        'discount', COALESCE(p.points_discount, 0),
        'final_price', b.final_price
    ) AS pricing,

    json_build_object(
        'reservation_status', b.status,
        'rejection_reason', b.rejection_reason
    ) AS status,

    json_build_object(
        'payment_method', p.method,
        'payment_status', p.status
    ) AS payment,

    json_build_object(
        'proof_id', pr.id,
        'image_url', pr.image_url,
        'message', pr.note,
        'status', COALESCE(pr.status, 'not_submitted'),
        'reviewed_at', b.updated_at
    ) AS payment_proof,

    json_build_object(
        'created_at', b.created_at,
        'updated_at', b.updated_at
    ) AS meta

FROM bookings b
LEFT JOIN users u ON u.user_id = b.user_id
LEFT JOIN stadiums st ON st.id = b.stadium_id
LEFT JOIN time_slots ts ON ts.id = b.slot_id
LEFT JOIN payments p ON p.booking_id = b.id
LEFT JOIN payment_proofs pr ON pr.payment_id = p.id
`
      );
      res
        .status(httpStatusCodes.OK)
        .send({ status: "success", data: query.rows });
    } catch (error) {
      next(error);
    }
  };
  approveBook = async (req, res, next) => {
    try {
      const { bookId } = req.params;

      await pool.query("BEGIN");

      /* ───────── CHECK BOOKING ───────── */
      const bookingResult = await pool.query(
        "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
        [bookId],
      );

      if (bookingResult.rowCount === 0) {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.NOT_FOUND).send({
          status: "error",
          message: "Booking not found!",
        });
      }

      const booking = bookingResult.rows[0];

      if (booking.status === "expired") {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "The booking has expired!",
        });
      }

      if (booking.status === "verified") {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "Booking already approved!",
        });
      }

      /* ───────── CHECK PAYMENT ───────── */
      const paymentResult = await pool.query(
        "SELECT * FROM payments WHERE booking_id = $1 FOR UPDATE",
        [bookId],
      );

      if (paymentResult.rowCount === 0) {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "No payment found!",
        });
      }

      const payment = paymentResult.rows[0];

      if (payment.status === "verified") {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "Payment already verified!",
        });
      }

      /* ───────── APPROVE BOOKING ───────── */
      await pool.query(
        `UPDATE bookings
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2`,
        ["verified", bookId],
      );

      /* ───────── APPROVE PAYMENT ───────── */
      await pool.query(
        `UPDATE payments
       SET status = $1
       WHERE booking_id = $2`,
        ["verified", bookId],
      );

      /* ───────── APPROVE PAYMENT PROOF (Whish only) ───────── */
      if (payment.method === "whish") {
        await pool.query(
          `UPDATE payment_proofs
         SET status = $1
         WHERE payment_id = $2`,
          ["verified", payment.id],
        );
      }

      await pool.query("COMMIT");
      await sendNotification(
        booking.user_id,
        "booking Accepted",
        "Your reservation has been accepted by admin",
        "bookings",
        booking.id,
      );

      return res.status(httpStatusCodes.OK).send({
        status: "success",
        message: "Booking approved successfully.",
      });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  };

  rejectBook = async (req, res, next) => {
    try {
      const { bookId } = req.params;
      const { rejection_reason } = req.body;

      if (!rejection_reason || rejection_reason.trim() === "") {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "Rejection reason is required!",
        });
      }

      await pool.query("BEGIN");

      /* ───────── CHECK BOOKING ───────── */
      const bookingResult = await pool.query(
        "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
        [bookId],
      );

      if (bookingResult.rowCount === 0) {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.NOT_FOUND).send({
          status: "error",
          message: "Booking not found!",
        });
      }

      const booking = bookingResult.rows[0];

      if (booking.status === "expired") {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "Booking already expired!",
        });
      }

      if (booking.status === "verified") {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message:
            "Verified bookings should be cancelled/refunded, not rejected!",
        });
      }

      if (booking.status === "rejected") {
        await pool.query("ROLLBACK");
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "Booking already rejected!",
        });
      }

      /* ───────── CHECK PAYMENT ───────── */
      const paymentResult = await pool.query(
        "SELECT * FROM payments WHERE booking_id = $1 FOR UPDATE",
        [bookId],
      );

      let payment = null;

      if (paymentResult.rowCount > 0) {
        payment = paymentResult.rows[0];
      }

      /* ───────── REJECT BOOKING ───────── */
      await pool.query(
        `UPDATE bookings
       SET status = $1,
           rejection_reason = $2,
           updated_at = NOW()
       WHERE id = $3`,
        ["rejected", rejection_reason.trim(), bookId],
      );

      /* ───────── UPDATE PAYMENT ───────── */
      if (payment) {
        await pool.query(
          `UPDATE payments
         SET status = $1
         WHERE booking_id = $2`,
          ["failed", bookId],
        );

        /* ───────── REJECT PAYMENT PROOF (Whish only) ───────── */
        if (payment.method === "whish") {
          await pool.query(
            `UPDATE payment_proofs
           SET status = $1
           WHERE payment_id = $2`,
            ["rejected", payment.id],
          );
        }
      }

      await pool.query("COMMIT");
      await sendNotification(
        booking.user_id,
        "booking rejected",
        rejection_reason,
        "bookings",
        booking.id,
      );
      return res.status(httpStatusCodes.OK).send({
        status: "success",
        message: "Booking rejected successfully.",
      });
    } catch (error) {
      await pool.query("ROLLBACK");
      next(error);
    }
  };
  userliveLocation = async (req, res, next) => {
    try {
      const { userid } = req.params;
      const { latitude, longitude, speed } = req.body;
      if (!userid || !latitude || !longitude) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing parameters" });
      }
      const query = await pool.query(
        `
  INSERT INTO user_live_locations (user_id, location, speed)
  VALUES (
    $1,
    ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
    $4
  )
  ON CONFLICT (user_id)
  DO UPDATE SET
    location = ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
    speed = $4
  `,
        [userid, longitude, latitude, speed],
      );
      console.log(
        "userid : ",
        userid,
        " latitude : ",
        latitude,
        " longitude : ",
        longitude,
        "speed",
        speed,
      );

      return res
        .status(httpStatusCodes.OK)
        .send({ status: "success", message: "success" });
    } catch (error) {
      next(error);
    }
  };
  getUsersLiveLocation = async (req, res, next) => {
    try {
      const query = await pool.query(
        "SELECT user_id as userid,ST_Y(location::geometry) AS latitude,ST_X(location::geometry) AS longitude,speed FROM user_live_locations;",
      );
      return res
        .status(httpStatusCodes.OK)
        .send({ status: "success", data: query.rows });
    } catch (error) {
      next(error);
    }
  };
  getReportData = async (req, res, next) => {
    try {
      const { adminId } = req.params;
      if (!adminId) {
        return res
          .status(httpStatusCodes.BAD_REQUEST)
          .send({ status: "error", message: "missing parameters" });
      }

      const summaryQuery = await pool.query(
        `
        SELECT
    COALESCE(
        SUM(
            CASE
                WHEN p.status = 'verified' THEN p.admin_amount
                ELSE 0
            END
        ),
        0
    ) AS total_revenue,

    COUNT(b.id) AS total_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'verified'
    ) AS confirmed_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'pending'
    ) AS pending_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'expired'
    ) AS expired_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'rejected'
    ) AS rejected_bookings,

    ROUND(
        COALESCE(
            SUM(
                CASE
                    WHEN p.status = 'verified'
                    THEN p.admin_amount
                    ELSE 0
                END
            ) /
            NULLIF(
                COUNT(*) FILTER (
                    WHERE b.status = 'verified'
                ),
                0
            ),
            0
        ),
        2
    ) AS average_booking_value

FROM bookings b
LEFT JOIN payments p
    ON p.booking_id = b.id
LEFT JOIN stadiums s
    ON s.id = b.stadium_id
WHERE s.admin_id = $1;
        `,
        [adminId],
      );

      const MonthQuery = await pool.query(
        `SELECT 
    SUM(admin_amount) AS revenue, 
    EXTRACT(MONTH FROM paid_at) AS payment_month
FROM payments 
left join bookings on payments.booking_id = bookings.id
left join stadiums on bookings.stadium_id = stadiums.id
WHERE extract(year from payments.paid_at) = extract(year from current_date) and payments.status=$1 and stadiums.admin_id=$2

GROUP BY 
    EXTRACT(MONTH FROM paid_at)
ORDER BY 
    payment_month
`,
        ["verified", adminId],
      );
      const revenueData = [];
      for (const data of MonthQuery.rows) {
        if (data) {
          const date = new Date(2000, data.payment_month - 1, 1);

          const monthName = date.toLocaleString("en-US", { month: "long" });
          revenueData.push({ month: monthName, revenue: data.revenue });
        }
      }
      const bookingsData = [];
      const bookingsQuery = await pool.query(
        `
  select count(bookings.id) , bookings.status from bookings
left join stadiums on stadiums.id= bookings.stadium_id
where stadiums.admin_id=$1
group by bookings.status`,
        [adminId],
      );
      for (const data of bookingsQuery.rows) {
        if (data) {
          switch (data.status) {
            case "expired":
              bookingsData.push({ status: "cancelled", count: data.count });
              break;
            case "pending":
              bookingsData.push({ status: "pending", count: data.count });
              break;
            case "verified":
              bookingsData.push({ status: "completed", count: data.count });
              break;
            case "rejected":
              bookingsData.push({ status: "rejected", count: data.count });
              break;
            default:
              break;
          }
        }
      }
      const dayQuery = await pool.query(
        `
        select count(bookings.id) ,  booking_date from bookings
left join stadiums on stadiums.id= bookings.stadium_id
 WHERE extract(year from bookings.booking_date) = extract(year from current_date) and stadiums.admin_id=$1 and bookings.status=$2
group by booking_date
order by booking_date
`,
        [adminId, "verified"],
      );
      const dayData = [];
      for (const data of dayQuery.rows) {
        if (data) {
          const dayName = data.booking_date.toLocaleString("en-US", {
            weekday: "long",
          });
          const index = dayData.findIndex((d) => d.day === dayName);

          if (index === -1) {
            dayData.push({ day: dayName, count: parseInt(data.count) });
          } else {
            dayData[index].count += parseInt(data.count);
          }
        }
      }
      const paymentMethodQuery = await pool.query(
        `select count(payments.id) ,  payments.method from payments
left join bookings on payments.booking_id = bookings.id
left join stadiums on stadiums.id= bookings.stadium_id
 WHERE extract(year from bookings.booking_date) = extract(year from current_date) and stadiums.admin_id=$1 and bookings.status=$2
group by payments.method
`,
        [adminId, "verified"],
      );
      return res.status(httpStatusCodes.OK).send({
        status: "success",
        data: {
          summary: summaryQuery.rows,
          revenue_by_month: revenueData,
          bookings_by_status: bookingsData,
          bookings_by_day: dayData,
          payment_methods: paymentMethodQuery.rows,
        },
      });
    } catch (error) {
      next(error);
    }
  };
   getAllReports = async (req, res, next) => {
    try {
      

      const summaryQuery = await pool.query(
        `
        SELECT
    COALESCE(
        SUM(
            CASE
                WHEN p.status = 'verified' THEN p.admin_amount
                ELSE 0
            END
        ),
        0
    ) AS total_revenue,

    COUNT(b.id) AS total_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'verified'
    ) AS confirmed_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'pending'
    ) AS pending_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'expired'
    ) AS expired_bookings,

    COUNT(*) FILTER (
        WHERE b.status = 'rejected'
    ) AS rejected_bookings,

    ROUND(
        COALESCE(
            SUM(
                CASE
                    WHEN p.status = 'verified'
                    THEN p.admin_amount
                    ELSE 0
                END
            ) /
            NULLIF(
                COUNT(*) FILTER (
                    WHERE b.status = 'verified'
                ),
                0
            ),
            0
        ),
        2
    ) AS average_booking_value

FROM bookings b
LEFT JOIN payments p
    ON p.booking_id = b.id
LEFT JOIN stadiums s
    ON s.id = b.stadium_id

        `,
        
      );

      const MonthQuery = await pool.query(
        `SELECT 
    SUM(admin_amount) AS revenue, 
    EXTRACT(MONTH FROM paid_at) AS payment_month
FROM payments 
left join bookings on payments.booking_id = bookings.id
left join stadiums on bookings.stadium_id = stadiums.id
WHERE extract(year from payments.paid_at) = extract(year from current_date) and payments.status=$1

GROUP BY 
    EXTRACT(MONTH FROM paid_at)
ORDER BY 
    payment_month
`,
        ["verified"],
      );
      const revenueData = [];
      for (const data of MonthQuery.rows) {
        if (data) {
          const date = new Date(2000, data.payment_month - 1, 1);

          const monthName = date.toLocaleString("en-US", { month: "long" });
          revenueData.push({ month: monthName, revenue: data.revenue });
        }
      }
      const bookingsData = [];
      const bookingsQuery = await pool.query(
        `
  select count(bookings.id) , bookings.status from bookings
left join stadiums on stadiums.id= bookings.stadium_id

group by bookings.status`,
       
      );
      for (const data of bookingsQuery.rows) {
        if (data) {
          switch (data.status) {
            case "expired":
              bookingsData.push({ status: "cancelled", count: data.count });
              break;
            case "pending":
              bookingsData.push({ status: "pending", count: data.count });
              break;
            case "verified":
              bookingsData.push({ status: "completed", count: data.count });
              break;
            case "rejected":
              bookingsData.push({ status: "rejected", count: data.count });
              break;
            default:
              break;
          }
        }
      }
      const dayQuery = await pool.query(
        `
        select count(bookings.id) ,  booking_date from bookings
left join stadiums on stadiums.id= bookings.stadium_id
 WHERE extract(year from bookings.booking_date) = extract(year from current_date) and bookings.status=$1
group by booking_date
order by booking_date
`,
        ["verified"],
      );
      const dayData = [];
      for (const data of dayQuery.rows) {
        if (data) {
          const dayName = data.booking_date.toLocaleString("en-US", {
            weekday: "long",
          });
          const index = dayData.findIndex((d) => d.day === dayName);

          if (index === -1) {
            dayData.push({ day: dayName, count: parseInt(data.count) });
          } else {
            dayData[index].count += parseInt(data.count);
          }
        }
      }
      const paymentMethodQuery = await pool.query(
        `select count(payments.id) ,  payments.method from payments
left join bookings on payments.booking_id = bookings.id
left join stadiums on stadiums.id= bookings.stadium_id
 WHERE extract(year from bookings.booking_date) = extract(year from current_date) and bookings.status=$1
group by payments.method
`,
        ["verified"],
      );
      return res.status(httpStatusCodes.OK).send({
        status: "success",
        data: {
          summary: summaryQuery.rows,
          revenue_by_month: revenueData,
          bookings_by_status: bookingsData,
          bookings_by_day: dayData,
          payment_methods: paymentMethodQuery.rows,
        },
      });
    } catch (error) {
      next(error);
    }
  };
  getPaymentsAdmin = async (req, res, next) => {
    try {
      const { adminId } = req.params;

      if (!adminId) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "missing parameters",
        });
      }

      const query = await pool.query(
        `
      SELECT json_build_object(

  'filters', json_build_object(
    'status', ARRAY['all', 'pending', 'verified', 'rejected'],
    'payment_method', ARRAY['all', 'cash', 'omt', 'card'],
    'date_range', ARRAY['today', 'this_week', 'this_month', 'custom']
  ),

  'payments',
    (SELECT json_agg(
        json_build_object(
          'payment_id', p.id,
          'booking_id', b.id,

          'customer', json_build_object(
            'id', u.user_id,
            'name', u.name,
            'phone', u.phone
          ),

          'stadium', json_build_object(
            'id', s.id,
            'name', s.name
          ),

          'amount', p.amount,
          'currency', 'USD',
          'payment_method', p.method,
          'payment_status', p.status,

          'proof_image',
            (SELECT pp.image_url
             FROM payment_proofs pp
             WHERE pp.payment_id = p.id
             LIMIT 1
            ),

          'created_at', p.created_at,
          'rejection_reason', b.rejection_reason

        )
        ORDER BY p.created_at DESC
    )
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    JOIN users u ON u.user_id = b.user_id
    JOIN stadiums s ON s.id = b.stadium_id
    WHERE s.admin_id = $1
    ),

  'summary', json_build_object(

    'total_revenue',
      (SELECT COALESCE(SUM(p.amount), 0)
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE p.status = 'verified'
         AND s.admin_id = $1),

    'pending_amount',
      (SELECT COALESCE(SUM(p.amount), 0)
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE p.status = 'pending'
         AND s.admin_id = $1),

    'verified_amount',
      (SELECT COALESCE(SUM(p.amount), 0)
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE p.status = 'verified'
         AND s.admin_id = $1),

    'rejected_amount',
      (SELECT COALESCE(SUM(p.amount), 0)
       FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       JOIN stadiums s ON s.id = b.stadium_id
       WHERE p.status = 'rejected'
         AND s.admin_id = $1)

  )

) AS data;
      `,
        [adminId],
      );

      const data = query.rows?.[0]?.data || null;

      return res.status(httpStatusCodes.OK).send({
        status: "success",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
  getAdminReviews = async (req, res, next) => {
    try {
      const { adminId } = req.params;

      if (!adminId) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "missing parameters",
        });
      }
      const query = await pool.query(
        `
     SELECT json_build_object(

  'reviews',
    (
      SELECT json_agg(
        json_build_object(
          'id', r.id,
          'user_id', r.user_id,
          'stadium_id', r.stadium_id,
          'booking_id', r.booking_id,
          'rating', r.rating,
          'comment', r.comment,
          'created_at', r.created_at,

          'user', json_build_object(
            'name', u.name,
            'profile_image', u.profile_image
          ),

          'stadium', json_build_object(
            'name', s.name
          )
        )
        ORDER BY r.created_at DESC
      )
      FROM reviews r
      JOIN users u ON u.user_id = r.user_id
      JOIN stadiums s ON s.id = r.stadium_id
      WHERE s.admin_id = $1
    )

) AS data;
      `,
        [adminId],
      );
      const data = query.rows?.[0]?.data || null;

      return res.status(httpStatusCodes.OK).send({
        status: "success",
        data,
      });
    } catch (error) {
      next(error);
    }
  };
  getSuperAdminStadiums = async (req, res, next) => {
    try {
      const query = await pool.query(
        `SELECT 
    s.id,
    s.name,
    s.location,
    s.price_per_hour,
    s.description,
    s.capacity,
    s.rating,
    s.is_active,
    s.longitude,
    s.latitude,
    s.admin_id as adminId,

    COALESCE(b.total_bookings, 0) AS totalBookings,
    COALESCE(b.bookings_today, 0) AS bookingsToday,
    COALESCE(p.revenue, 0) AS revenue,
    COALESCE(i.images, '[]') AS images,
    COALESCE(a.availability, '[]') AS availability,
    COALESCE(sf.Stadiumfeatures, '[]') AS stadiumFeatures

FROM stadiums s

-- bookings
LEFT JOIN (
    SELECT 
        stadium_id,
        COUNT(*) AS total_bookings,
        COUNT(*) FILTER (
            WHERE booking_date >= CURRENT_DATE
              AND booking_date < CURRENT_DATE + INTERVAL '1 day'
        ) AS bookings_today
    FROM bookings
    GROUP BY stadium_id
) b ON s.id = b.stadium_id

-- revenue
LEFT JOIN (
    SELECT 
        b.stadium_id,
        SUM(p.admin_amount) AS revenue
    FROM payments p
    JOIN bookings b ON b.id = p.booking_id
    GROUP BY b.stadium_id
) p ON s.id = p.stadium_id

-- images
LEFT JOIN (
    SELECT 
        stadium_id,
        JSON_AGG(image_url) AS images
    FROM stadium_images
    GROUP BY stadium_id
) i ON s.id = i.stadium_id

-- availability
LEFT JOIN (
    SELECT 
        stadium_id,
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'day', day_of_week,
                'openTime', open_time,
                'closeTime', close_time
            )
        ) AS availability
    FROM stadium_availability
    GROUP BY stadium_id
) a ON s.id = a.stadium_id

-- features
LEFT JOIN (
    SELECT 
        sf.stadium_id,
        JSON_AGG(
            JSON_BUILD_OBJECT(
                'name', f.name,
                'icon', f.icon
            )
        ) AS Stadiumfeatures
    FROM stadium_features sf
    INNER JOIN features f ON sf.feature_id = f.id
    GROUP BY sf.stadium_id
) sf ON sf.stadium_id = s.id;`,
      );
      return res.status(httpStatusCodes.OK).send({
        status: "success",
        data: query.rows,
      });
    } catch (error) {
      next(error);
    }
  }
  deleteDiscount = async (req, res, next) => {
    try {
      const { discountId } = req.params;
      if (!discountId) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "missing parameters",
        });
      }
      await pool.query("DELETE FROM stadium_discounts WHERE id=$1", [discountId]);
      return res.status(httpStatusCodes.OK).send({
        status: "success",
        message: "Discount deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
  addDiscount = async (req, res, next) => {
    try {
      const { stadiumId } = req.params;
      const { name,dayOfWeek,startTime ,endTime,discountPercent } = req.body;

     if (!stadiumId || !name || !dayOfWeek || !startTime || !endTime || !discountPercent) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "missing parameters",
        });
      }
      await pool.query(
        `INSERT INTO stadium_discounts (stadium_id, name, start_time, end_time, day_of_week, discount_percent)
       VALUES ($1, $2, $3, $4, $5, $6)`,
        [stadiumId, name, startTime, endTime, dayOfWeek, discountPercent], 
      );
      return res.status(httpStatusCodes.OK).send({
        status: "success",
        message: "Discount added successfully",
      });
    } catch (error) {
      next(error);
    }
  }
  getDetailsUserWithStadium = async(req, res, next) => {
    try {
      const { stadiumId } = req.params;
      const {userid} = req.body;
      if (!stadiumId || !userid) {
        return res.status(httpStatusCodes.BAD_REQUEST).send({
          status: "error",
          message: "missing parameters",
        });
      }
    
    const query=`SELECT json_build_object(

    'user',
    (
        SELECT row_to_json(u)
        FROM (
            SELECT
                user_id,
                name,
                phone,
                email,
                profile_image
            FROM users
            WHERE user_id = $2
        ) u
    ),

    'stadium',
    (
        SELECT row_to_json(s)
        FROM (
            SELECT
                id,
                name,
                location,
                price_per_hour,
                description,
                capacity,
                rating,
                is_active,
                longitude,
                latitude
            FROM stadiums
            WHERE id = $1
        ) s
    ),
   'images',
(
    SELECT COALESCE(
        json_agg(
            json_build_object(
                'image_url', image_url
            )
        ),
        '[]'::json
    )
    FROM stadium_images
    WHERE stadium_id = $1
),

    'stats',
    (
        SELECT json_build_object(
            'total_bookings',
            (
                SELECT COUNT(*)
                FROM bookings
                WHERE stadium_id = $1
                AND user_id = $2
            ),

            'total_reviews',
            (
                SELECT COUNT(*)
                FROM reviews
                WHERE stadium_id = $1
                AND user_id = $2
            ),

            'average_rating_given',
            (
                SELECT ROUND(COALESCE(AVG(rating),0)::numeric,1)
                FROM reviews
                WHERE stadium_id = $1
                AND user_id = $2
            ),

            'total_paid',
            (
                SELECT COALESCE(SUM(p.amount),0)
                FROM payments p
                JOIN bookings b ON b.id = p.booking_id
                WHERE b.stadium_id = $1
                AND b.user_id = $2
            )
        )
    ),

    'bookings',
    (
        SELECT COALESCE(json_agg(b),'[]'::json)
        FROM (
            SELECT
                bookings.id,
                bookings.booking_date,
                time_slots.start_time,
                time_slots.end_time,
                bookings.status,
                bookings.total_price,
                bookings.created_at
            FROM bookings
            left join time_slots time_slots on time_slots.id = bookings.slot_id
            WHERE bookings.stadium_id = $1
            AND bookings.user_id = $2
            ORDER BY bookings.created_at DESC
        ) b
    ),

    'reviews',
    (
        SELECT COALESCE(json_agg(r),'[]'::json)
        FROM (
            SELECT
                id AS review_id,
                booking_id,
                rating,
                comment,
                created_at
            FROM reviews
            WHERE stadium_id = $1
            AND user_id = $2
            ORDER BY created_at DESC
        ) r
    ),

    'payments',
    (
        SELECT COALESCE(json_agg(p),'[]'::json)
        FROM (
            SELECT
                pay.id,
                pay.booking_id,
                pay.amount,
                pay.method,
                pay.status,
                pay.paid_at
            FROM payments pay
            JOIN bookings b ON b.id = pay.booking_id
            WHERE b.stadium_id = $1
            AND b.user_id = $2
            ORDER BY pay.paid_at DESC
        ) p
    )

) AS data;`
 const result = await pool.query(query, [stadiumId, userid]);

res.status(200).json({
  status: "success",
  data: result.rows[0].data,
});
    } catch (error) {
      next(error);
    }
  }
}
module.exports = new stadiumController();

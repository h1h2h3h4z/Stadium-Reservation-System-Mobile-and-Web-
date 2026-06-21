const express = require('express');
const app = express();
const AuthRoutes = require('./modules/auth/auth.routes')
const stadiumRoutes = require('./modules/stadiums/stadiums.route')
const reserveRoutes = require('./modules/reservations/reservation.route')
const errorHandler = require('./errors/errorHandler')
const path = require("path"); 
const cookieParser = require("cookie-parser");
const cors = require('cors');
const startExpireBookingsJob = require('./jobs/expireBookings');
const NotifieExpiredBook = require('./jobs/notifiexpiredBooking');
const NotifyUserForBooking = require('./jobs/notifyUserForBooking');
const corsOptions = {
  origin: 'http://localhost:5173',
  optionsSuccessStatus: 200,
  credentials: true,

};
startExpireBookingsJob();
NotifieExpiredBook()
NotifyUserForBooking()
app.use(cors(corsOptions)) 
app.use(cookieParser());
app.use(express.json())
app.use('/auth',AuthRoutes)
app.use('/stadium',stadiumRoutes)
app.use('/reserve',reserveRoutes)
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
app.use(errorHandler)

module.exports=app;






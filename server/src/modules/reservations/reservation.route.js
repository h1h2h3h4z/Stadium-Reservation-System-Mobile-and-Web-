const validate = require("../../middlewares/validate");
const asyncHandler = require("../../utils/asyncHandler");

const upload = require("../../utils/multerStorage");
const reservationController = require("./reservation.controller");
const addBookingValidation = require("./reservation.validation");

const router = require("express").Router();
router.post('/addbooking',addBookingValidation,validate,asyncHandler(reservationController.addBooking))
router.post('/payment',asyncHandler(reservationController.payment))
router.post('/bookingstatus',asyncHandler(reservationController.checkBookingStatus))
router.post('/paybywhish',upload.single('proove_image_url'),asyncHandler(reservationController.paywithwhish))
router.post('/paybycash',asyncHandler(reservationController.payByCash))
router.get('/checkbookinguser/:userid',asyncHandler(reservationController.checkBookinguser))
router.post('/confirmpayment',asyncHandler(reservationController.confirmPayment))
router.get('/getmybookings/:userid',asyncHandler(reservationController.getMyBookings))
router.get('/getpayments/:userId',asyncHandler(reservationController.getPayments))
router.get('/bookingdetails/:bookingId',asyncHandler(reservationController.getBookingDetails));
router.post("/submitreview",asyncHandler(reservationController.submitReview));
router.get('/getusersstadium/:stadiumId',asyncHandler(reservationController.getUsersStadium))
router.get('/getsuersdetailsstadium/:stadiumId',asyncHandler(reservationController.getUsersDetailsStadium))
router.post('/editbook/:bookId',asyncHandler(reservationController.editBook))
router.post('/editbookwithtime/:bookId',asyncHandler(reservationController.editBookWithTime))
router.get('/getallreservations',asyncHandler(reservationController.getAllReservations))
router.get('/getratingsuser/:userId',asyncHandler(reservationController.getRatingUser))
router.get('/checkotp/:userId',asyncHandler(reservationController.checkOtp))
router.post('/sendotp',asyncHandler(reservationController.sendOtp))
router.get('/verifyotp',asyncHandler(reservationController.verifyOtp))

module.exports = router
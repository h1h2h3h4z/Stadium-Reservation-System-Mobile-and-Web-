const validate = require("../../middlewares/validate");
const asyncHandler = require("../../utils/asyncHandler");
const addstadiumVlidation = require("./stadium.validation");
const stadiumController = require("./stadiums.controller");
const upload = require("../../utils/multerStorage");
const  checkAccessToken  = require("../../services/checkAccessTokenperRequset");

const router = require("express").Router();
router.post(
  "/addstadium",
  upload.array("stadiumImages"),
  addstadiumVlidation,
  validate,
  asyncHandler(stadiumController.addStadium),
);
router.get('/getstadiums',checkAccessToken,asyncHandler(stadiumController.getAllStadiums));
router.get('/getstadium/:stadiumid',asyncHandler(stadiumController.getStadium));
router.get('/getfeatures',asyncHandler(stadiumController.getFeatures));
router.get('/slots',asyncHandler(stadiumController.getTimeSlots));
router.post("/togglefavorites", asyncHandler(stadiumController.toogleFavorites));
router.get("/checkisfavorites", asyncHandler(stadiumController.checkIsFavorite));
router.get("/getfavorites/:user_id", asyncHandler(stadiumController.getFavorites));
router.get('/getadminstadium/:adminId',checkAccessToken,asyncHandler(stadiumController.getAdminStadium))
router.post('/editstadiumtimes/:stadiumId',checkAccessToken,asyncHandler(stadiumController.editStadiumTimes))
router.post('/editfeatures/:stadiumId',checkAccessToken,asyncHandler(stadiumController.editFeatures))
router.post('/editstadium/:stadiumId',checkAccessToken,upload.array("stadiumImages"),asyncHandler(stadiumController.editStadium))
router.post('/activedeactivestadium/:stadiumId',checkAccessToken,asyncHandler(stadiumController.enableDisableStadium))
router.get('/getadminbookings/:adminId',checkAccessToken,asyncHandler(stadiumController.getAdminBookings))
router.get('/getallbookings',asyncHandler(stadiumController.getAllBookings))
router.post('/approvebook/:bookId',checkAccessToken,asyncHandler(stadiumController.approveBook))
router.post('/rejectbook/:bookId',checkAccessToken,asyncHandler(stadiumController.rejectBook))
router.post('/userlivelocation/:userid',checkAccessToken,asyncHandler(stadiumController.userliveLocation))
router.get('/getuserslivelocation',asyncHandler(stadiumController.getUsersLiveLocation))
router.get('/getreports/:adminId',asyncHandler(stadiumController.getReportData))
router.get('/getallreports',asyncHandler(stadiumController.getAllReports))
router.get('/getpaymentsadmin/:adminId',asyncHandler(stadiumController.getPaymentsAdmin))
router.get('/getadminreviews/:adminId',asyncHandler(stadiumController.getAdminReviews))
router.get('/getsuperadminstadiums',asyncHandler(stadiumController.getSuperAdminStadiums))
router.delete('/deletediscount/:discountId',checkAccessToken,asyncHandler(stadiumController.deleteDiscount))
router.post('/adddiscount/:stadiumId',checkAccessToken,asyncHandler(stadiumController.addDiscount))
router.get('/getdetailsuserwithstadium/:stadiumId',asyncHandler(stadiumController.getDetailsUserWithStadium))
module.exports = router
 
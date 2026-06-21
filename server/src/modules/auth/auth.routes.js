const router = require("express").Router();
const asyncHandler = require("../../utils/asyncHandler");
const Controller = require("./auth.controller");
const {
  loginValidator,
  signUpValidator,
  googleValidator,
} = require("./auth.validation");
const validate = require("../../middlewares/validate");
const controller = new Controller();
const upload = require('../../utils/multerStorage');
router.get("/verify/:token", controller.VerifyEmail);
router.post("/login", loginValidator, validate, asyncHandler(controller.login));
router.post(
  "/signup",
  upload.single("profileImage"),
  signUpValidator,
  validate,
  asyncHandler(controller.signup),
);
router.post("/google-login", asyncHandler(controller.googleLogin));
router.post(
  "/google-login-withphone",
  googleValidator,
  validate,
  asyncHandler(controller.goolenewAccountLogin),
);
router.post('/logout',asyncHandler(controller.logout))
router.get("/getAllusers", asyncHandler(controller.getAllusers));
router.post("/savetokenfirebase",asyncHandler(controller.saveTokenFirebaseUser));
router.post('/removetokenfirebase',asyncHandler(controller.removeTokenFirebase))
router.post("/send-notification",asyncHandler(controller.sendNotification))
router.get("/getnotifications/:user_id",asyncHandler(controller.getNotifications))
router.put('/markasread/:notificationId',asyncHandler(controller.markAsRead));
router.delete('/deletenotification/:notificationId',asyncHandler(controller.deleteNotification))
router.post('/marktypeasread',asyncHandler(controller.markTypeAsRead))
router.get('/user/:id',asyncHandler(controller.getUserById))
router.get('/settings',asyncHandler(controller.getSettings))
router.get('/getrefreshaccesstoken',asyncHandler(controller.refreshToken))

router.post('/lastlogin/userid',asyncHandler(controller.setLastLogin))
router.get('/dashboardadmindata/:adminId',asyncHandler(controller.getDashboardAdminData))
router.get('/getallusersadmin',asyncHandler(controller.getAllUsersAdmin))
router.get('/getsystemsettings',asyncHandler(controller.getSystemSettings))
router.put('/updatesystemsettings',asyncHandler(controller.updateSystemSettings))
router.put('/resetpassword',asyncHandler(controller.changePassword))
router.put('/edit-profile/:userid',upload.single("profileImage"),asyncHandler(controller.updateProfile))
module.exports = router;

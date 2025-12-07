const express = require("express");
const otpController = require("./../controllers/otpController");
const router = express.Router();
router.route("/generate").post(otpController.generateOTP);
router.route("/verify").post(otpController.verifyOTP);
module.exports = router;

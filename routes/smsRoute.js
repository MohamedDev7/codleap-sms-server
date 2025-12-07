const express = require("express");
const smsController = require("./../controllers/smsController");
const router = express.Router();
router.route("/logs").get(smsController.getMessagesLogs);
router.route("/statistics").get(smsController.getStatistics);
router.route("/add").post(smsController.addMessages);
router.route("/balance").get(smsController.getBalance);

module.exports = router;

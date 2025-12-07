const express = require("express");
const whatsappController = require("./../controllers/whatsappCnntroller");
const router = express.Router();

// إرسال QR Code
router.route("/").get(whatsappController.getQRCodeFn);

// إرسال حالة الاتصال
router.route("/status").get(whatsappController.getStatus);

module.exports = router;

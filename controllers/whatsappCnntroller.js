// const qrcode = require("qrcode");
// const catchAsync = require("../utils/catchAsync");

const { isConnected, getQRCode, getConnectionState } = require("../whatsapp");

exports.getStatus = async (req, res) => {
	// Get userId from authenticated user
	const userId = String(req.user.id);
	const status = getConnectionState(userId);

	res.status(200).json({
		state: "success",
		statusCode: 200,
		status,
		isConnected: isConnected(userId),
	});
};

exports.getQRCodeFn = async (req, res) => {
	// Get userId from authenticated user
	const userId = String(req.user.id);
	try {
		const qr = await getQRCode(userId);
		console.log(`User ${userId} - QR:`, qr ? "Generated" : "null");

		if (qr) {
			res.status(200).json({
				state: "success",
				statusCode: 200,
				qr,
			});
		} else {
			res.status(200).json({
				state: "success",
				statusCode: 200,
				message: "Already connected",
				qr: null,
			});
		}
	} catch (err) {
		console.error(`Error generating QR for user ${userId}:`, err);
		res.status(500).json({ error: "Failed to generate QR" });
	}
};

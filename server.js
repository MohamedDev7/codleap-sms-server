const dotenv = require("dotenv");
dotenv.config({ path: "./config.env" });
const app = require("./app");
const port = process.env.PORT;
const fs = require("fs");
const qrcode = require("qrcode");
const { Server } = require("socket.io");
const { Worker } = require("bullmq");
const {
	initializeBaileys,
	sendMessage,
	sendImage,
	sendFile,
	getQRCode,
	isConnected,
	getConnectionState,
	broadcastConnectionState,
	setSocketIO,
	restoreExistingSessions,
} = require("./whatsapp");

// إعداد Socket.IO
const io = new Server(app.listen(port), {
	cors: {
		origin: "*",
		methods: ["GET", "POST"],
	},
});

// تخزين اتصالات Socket.IO لكل عميل
const userSockets = {};

io.on("connection", (socket) => {
	console.log(`[Socket.IO] Client connected: ${socket.id}`);

	socket.on("register", (userId) => {
		console.log(
			`[Socket.IO] Register event received for userId: ${userId} (type: ${typeof userId})`
		);

		// Convert userId to string to match session keys
		const userIdStr = String(userId);
		userSockets[userIdStr] = socket;

		console.log(
			`[Socket.IO] ✅ User ${userIdStr} registered for socket updates`
		);
		console.log(
			`[Socket.IO] Total registered users:`,
			Object.keys(userSockets)
		);

		// Send current connection state immediately after registration
		const currentState = getConnectionState(userIdStr);
		console.log(
			`[Socket.IO] Current WhatsApp state for user ${userIdStr}: "${currentState}"`
		);
		console.log(`[Socket.IO] Emitting whatsapp-status to socket ${socket.id}`);
		socket.emit("whatsapp-status", { status: currentState });
	});

	socket.on("disconnect", () => {
		for (const userId in userSockets) {
			if (userSockets[userId] === socket) {
				console.log(`[Socket.IO] User ${userId} disconnected`);
				delete userSockets[userId];
				break;
			}
		}
		console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
	});
});

// Link userSockets to whatsapp module for broadcasting
setSocketIO(userSockets);

// Restore existing WhatsApp sessions on server startup
restoreExistingSessions().catch((err) => {
	console.error("[WhatsApp] Error restoring sessions:", err);
});

// إرسال QR كصورة
app.get("/whatsapp/qr/:userId", async (req, res) => {
	const userId = req.params.userId;
	try {
		// Get QR code (will initialize if needed)
		const qr = await getQRCode(userId);

		if (qr) {
			const qrImage = await qrcode.toBuffer(qr, { type: "png" });
			res.setHeader("Content-Type", "image/png");
			res.send(qrImage);
		} else {
			// User is already connected, no QR needed
			res.status(200).send("Already connected");
		}
	} catch (err) {
		console.error("Error generating QR code:", err);
		res.status(500).send("Error generating QR code");
	}
});

// إرسال رسالة
app.post("/whatsapp/send/:userId", async (req, res) => {
	const userId = req.params.userId;
	const { recipient, message, image, pdf } = req.body;
	const formattedNumber = `${recipient}@s.whatsapp.net`;

	try {
		if (image) {
			await sendImage(userId, formattedNumber, image, "", message);
		} else if (pdf) {
			await sendFile(userId, formattedNumber, pdf, "", message);
		} else {
			await sendMessage(userId, formattedNumber, message);
		}
		res.json({ success: true });
	} catch (err) {
		res.status(500).json({ error: err.message });
	}
});

// worker للإرسال من queue
(async () => {
	try {
		const worker = new Worker(
			"notification",
			async (job) => {
				const { userId, recipient, message, image, pdf, deleteAfterSend } =
					job.data;
				const fileToDelete = image || pdf;
				const formattedNumber = `${recipient}@s.whatsapp.net`;

				try {
					if (image) {
						await sendImage(userId, formattedNumber, image, "", message);
					} else if (pdf) {
						await sendFile(userId, formattedNumber, pdf, "", message);
					} else {
						await sendMessage(userId, formattedNumber, message);
					}
					if (deleteAfterSend && fileToDelete) {
						fs.unlink(fileToDelete, (err) => {
							if (err) {
								console.error("Failed to delete file:", fileToDelete, err);
							} else {
								console.log("Deleted file after all sends:", fileToDelete);
							}
						});
					}
				} catch (err) {
					throw err;
				}
			},
			{
				connection: {
					host: "127.0.0.1",
					port: 6379,
				},
				backoff: {
					type: "exponential",
					delay: 5000,
				},
			}
		);
		worker.on("failed", (job, err) => {
			console.error(`❌ Job ${job.id} failed:`, err);
		});
	} catch (err) {
		console.error("❌ Error initializing worker:", err);
	}
})();

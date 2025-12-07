const crypto = require("crypto");
if (!global.crypto) {
	global.crypto = {
		getRandomValues: (arr) => crypto.randomBytes(arr.length),
		subtle: crypto.webcrypto.subtle,
	};
}
const {
	default: makeWASocket,
	useMultiFileAuthState,
	fetchLatestBaileysVersion,
	DisconnectReason,
} = require("@whiskeysockets/baileys");
const path = require("path");
const fs = require("fs");

const sessions = {};
const initializingUsers = new Set(); // Track users currently being initialized
let userSockets = {}; // يجب أن تُمرر من server.js

function setSocketIO(sockets) {
	userSockets = sockets; // Use direct reference instead of Object.assign
}

function broadcastConnectionState(userId, state) {
	console.log(
		`[WhatsApp] broadcastConnectionState called: userId=${userId}, state=${state}`
	);

	// Store the state in the session
	if (sessions[userId]) {
		sessions[userId].connectionState = state;
		console.log(
			`[WhatsApp] State "${state}" stored in session for user ${userId}`
		);
	} else {
		console.log(
			`[WhatsApp] WARNING: No session found for user ${userId}, cannot store state`
		);
	}

	// Broadcast to socket if user is connected
	const socket = userSockets[userId];
	console.log(
		`[WhatsApp] Checking socket for user ${userId}:`,
		socket ? "FOUND" : "NOT FOUND"
	);
	console.log(
		`[WhatsApp] Total registered sockets:`,
		Object.keys(userSockets).length
	);

	if (socket) {
		console.log(
			`[WhatsApp] ✅ Broadcasting state "${state}" to user ${userId} via socket ${socket.id}`
		);
		socket.emit("whatsapp-status", { status: state });
	} else {
		console.log(
			`[WhatsApp] ⚠️ No socket found for user ${userId}, state "${state}" stored in session only`
		);
	}
}

async function initializeBaileys(userId) {
	console.log(`[WhatsApp] initializeBaileys called for userId: ${userId}`);

	// Check if session already exists and is valid
	if (sessions[userId]) {
		console.log(`[WhatsApp] ⚠️ Session already exists for user ${userId}`);
		// Check if it's connected
		if (sessions[userId].sock && sessions[userId].sock.user) {
			console.log(
				`[WhatsApp] User ${userId} is already connected, returning existing session`
			);
			return { sock: sessions[userId].sock, qrCode: null };
		} else {
			console.log(
				`[WhatsApp] Existing session for user ${userId} is not connected, cleaning up...`
			);
			delete sessions[userId];
		}
	}

	// Check if already initializing
	if (initializingUsers.has(userId)) {
		console.log(
			`[WhatsApp] ⚠️ User ${userId} is already being initialized, waiting...`
		);
		// Wait for existing initialization to complete
		let waitCount = 0;
		while (initializingUsers.has(userId) && waitCount < 300) {
			// Max 30 seconds
			await new Promise((resolve) => setTimeout(resolve, 100));
			waitCount++;
		}
		// Return the session that was created
		if (sessions[userId]) {
			console.log(
				`[WhatsApp] Returning session created by parallel initialization for user ${userId}`
			);
			return { sock: sessions[userId].sock, qrCode: sessions[userId].qrCode };
		}
	}

	// Mark as initializing
	initializingUsers.add(userId);
	console.log(`[WhatsApp] 🔄 Starting NEW initialization for user ${userId}`);

	const authFolder = path.join(__dirname, "baileys_auth", userId);
	console.log(`[WhatsApp] Auth folder: ${authFolder}`);

	try {
		const { state, saveCreds } = await useMultiFileAuthState(authFolder);
		const { version } = await fetchLatestBaileysVersion();

		const sock = makeWASocket({
			version,
			auth: state,
			printQRInTerminal: false,
		});

		sock.ev.on("creds.update", saveCreds);

		let qrCode = null;

		// Create a promise to wait for QR code generation or connection
		const qrPromise = new Promise((resolve, reject) => {
			let resolved = false;

			// Timeout after 30 seconds if no QR or connection
			const timeout = setTimeout(() => {
				if (!resolved) {
					resolved = true;
					console.log(
						`[WhatsApp] Timeout waiting for QR/connection for user ${userId}`
					);
					reject(new Error("Timeout waiting for QR code or connection"));
				}
			}, 30000);

			sock.ev.on("connection.update", (update) => {
				const { connection, lastDisconnect, qr } = update;

				if (qr && !resolved) {
					qrCode = qr;
					// Update session with new QR code
					if (sessions[userId]) {
						sessions[userId].qrCode = qr;
					}
					// Broadcast QR via socket
					if (userSockets[userId]) {
						userSockets[userId].emit("whatsapp-qr", { qr });
					}
					console.log(`[WhatsApp] QR code generated for user ${userId}`);
					// Resolve promise with QR code
					clearTimeout(timeout);
					resolved = true;
					resolve(qr);
				}

				if (connection === "close") {
					const shouldReconnect =
						lastDisconnect?.error?.output?.statusCode !==
						DisconnectReason.loggedOut;
					console.log(
						`[WhatsApp] Connection closed for user ${userId}, shouldReconnect: ${shouldReconnect}, reason: ${lastDisconnect?.error?.output?.statusCode}`
					);

					if (shouldReconnect) {
						// Connection lost, will reconnect silently (don't broadcast reconnecting state)
						console.log(
							`[WhatsApp] Will attempt to reconnect user ${userId} in 5 seconds...`
						);
						delete sessions[userId];
						setTimeout(() => {
							initializeBaileys(userId).catch(console.error);
						}, 5000); // Wait 5 seconds before reconnecting
					} else {
						// User logged out - clear session completely
						console.log(
							`[WhatsApp] User ${userId} logged out, clearing session and credentials`
						);
						broadcastConnectionState(userId, "disconnected");
						delete sessions[userId];

						// Delete the auth folder to remove invalid credentials
						const authFolder = path.join(__dirname, "baileys_auth", userId);
						if (fs.existsSync(authFolder)) {
							try {
								fs.rmSync(authFolder, { recursive: true, force: true });
								console.log(
									`[WhatsApp] Deleted auth folder for user ${userId}`
								);
							} catch (err) {
								console.error(
									`[WhatsApp] Failed to delete auth folder for user ${userId}:`,
									err
								);
							}
						}
					}
				} else if (connection === "open") {
					console.log(`[WhatsApp] Connection opened for user ${userId}`);
					broadcastConnectionState(userId, "connected");
					// Resolve with null if already connected (no QR needed)
					if (!resolved) {
						clearTimeout(timeout);
						resolved = true;
						resolve(null);
					}
				}
				// Don't broadcast "connecting" state - just log it
				else if (connection === "connecting") {
					console.log(
						`[WhatsApp] User ${userId} is connecting... (not broadcasting)`
					);
				}
			});
		});

		sessions[userId] = {
			sock,
			qrCode,
			qrPromise,
			connectionState: "disconnected", // Start as disconnected, will change to connected when open
		};

		// Wait for QR code or connection
		try {
			const generatedQr = await qrPromise;
			if (sessions[userId]) {
				sessions[userId].qrCode = generatedQr;
			}
			console.log(`[WhatsApp] ✅ Initialization complete for user ${userId}`);
			return { sock, qrCode: generatedQr };
		} catch (err) {
			console.error(
				`[WhatsApp] Error initializing Baileys for user ${userId}:`,
				err.message
			);
			// Clean up failed session
			delete sessions[userId];
			throw err;
		} finally {
			// Remove from initializing set
			initializingUsers.delete(userId);
			console.log(`[WhatsApp] Removed user ${userId} from initializing set`);
		}
	} catch (err) {
		// Clean up on error
		initializingUsers.delete(userId);
		throw err;
	}
}

async function sendMessage(userId, to, message) {
	const session = sessions[userId];
	if (!session || !session.sock)
		throw new Error("WhatsApp client not initialized for user");
	return session.sock.sendMessage(to, { text: message });
}

async function sendImage(userId, to, image, filename = "", caption = "") {
	const session = sessions[userId];
	if (!session || !session.sock)
		throw new Error("WhatsApp client not initialized for user");

	let buffer;
	if (Buffer.isBuffer(image)) {
		buffer = image;
	} else if (typeof image === "string") {
		buffer = fs.readFileSync(image);
	} else {
		throw new Error("sendImage expects a file path or Buffer");
	}

	return session.sock.sendMessage(to, { image: buffer, caption });
}

async function sendFile(userId, to, file, filename = "", caption = "") {
	const session = sessions[userId];
	if (!session || !session.sock)
		throw new Error("WhatsApp client not initialized for user");

	let buffer;
	if (Buffer.isBuffer(file)) {
		buffer = file;
	} else if (typeof file === "string") {
		buffer = fs.readFileSync(file);
	} else {
		throw new Error("sendFile expects a file path or Buffer");
	}

	return session.sock.sendMessage(to, {
		document: buffer,
		mimetype: "application/pdf",
		fileName: filename,
		caption,
	});
}

async function getQRCode(userId) {
	console.log(`[WhatsApp] getQRCode called for userId: ${userId}`);

	// Check if user is already connected
	if (isConnected(userId)) {
		console.log(`[WhatsApp] User ${userId} is already connected, no QR needed`);
		return null;
	}

	// Check if user is currently being initialized
	if (initializingUsers.has(userId)) {
		console.log(
			`[WhatsApp] User ${userId} is currently being initialized, waiting...`
		);
		// Wait for initialization to complete
		while (initializingUsers.has(userId)) {
			await new Promise((resolve) => setTimeout(resolve, 100));
		}
		// After initialization, check if session exists
		if (sessions[userId]) {
			return sessions[userId].qrCode;
		}
	}

	// If session doesn't exist, initialize new one
	if (!sessions[userId]) {
		console.log(
			`[WhatsApp] No session found for user ${userId}, initializing...`
		);
		try {
			const { qrCode } = await initializeBaileys(userId);
			return qrCode;
		} catch (err) {
			console.error(
				`[WhatsApp] Failed to initialize for user ${userId}:`,
				err.message
			);
			throw err;
		}
	}

	const session = sessions[userId];

	// If session exists but QR is not yet generated, wait for it
	if (session.qrPromise && !session.qrCode) {
		console.log(`[WhatsApp] Waiting for QR generation for user ${userId}...`);
		try {
			return await session.qrPromise;
		} catch (err) {
			console.error(
				`[WhatsApp] Failed to get QR for user ${userId}:`,
				err.message
			);
			throw err;
		}
	}

	console.log(`[WhatsApp] Returning existing QR for user ${userId}`);
	return session ? session.qrCode : null;
}

function isConnected(userId) {
	const session = sessions[userId];
	return session && session.sock && session.sock.user;
}

function getConnectionState(userId) {
	const session = sessions[userId];
	if (!session) return "disconnected";

	// Double-check: if session exists but sock.user is null, user is disconnected
	if (session.connectionState === "connected" && !session.sock?.user) {
		console.log(
			`[WhatsApp] Session exists for user ${userId} but not actually connected, updating state`
		);
		session.connectionState = "disconnected";
		return "disconnected";
	}

	return session.connectionState || "disconnected";
}

// Restore existing sessions on server startup
async function restoreExistingSessions() {
	console.log("[WhatsApp] Checking for existing sessions to restore...");
	const authBaseFolder = path.join(__dirname, "baileys_auth");

	// Check if baileys_auth folder exists
	if (!fs.existsSync(authBaseFolder)) {
		console.log("[WhatsApp] No baileys_auth folder found, skipping restore");
		return;
	}

	// Get all user folders
	const userFolders = fs.readdirSync(authBaseFolder).filter((folder) => {
		const folderPath = path.join(authBaseFolder, folder);
		return fs.statSync(folderPath).isDirectory();
	});

	console.log(
		`[WhatsApp] Found ${userFolders.length} user session(s) to restore`
	);

	// Restore each session
	for (const userId of userFolders) {
		try {
			// Skip if session already exists
			if (sessions[userId]) {
				console.log(
					`[WhatsApp] Session for user ${userId} already exists, skipping restore`
				);
				continue;
			}

			const credsPath = path.join(authBaseFolder, userId, "creds.json");
			// Only restore if creds.json exists (means user was logged in)
			if (fs.existsSync(credsPath)) {
				console.log(`[WhatsApp] Restoring session for user ${userId}...`);
				await initializeBaileys(userId);
			} else {
				console.log(
					`[WhatsApp] No credentials found for user ${userId}, skipping`
				);
			}
		} catch (err) {
			console.error(
				`[WhatsApp] Failed to restore session for user ${userId}:`,
				err.message
			);
		}
	}

	console.log("[WhatsApp] Session restoration complete");
}

module.exports = {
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
};

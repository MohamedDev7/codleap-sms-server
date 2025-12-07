const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { getModel } = require("../utils/modelSelect");
const { Op } = require("sequelize");
const countMessageParts = require("../utils/countMessageParts");
const { sendMessage, isConnected } = require("../whatsapp");
const { parsePhoneNumber, isValidPhoneNumber } = require("libphonenumber-js");

exports.getMessagesLogs = catchAsync(async (req, res, next) => {
	const MessageLogModel = getModel("2025", "messageLog");
	const page = Number(req.query.page) || 0;
	const limit = Number(req.query.limit) || 0;
	const status = req.query.status ? req.query.status.split(",") : [];
	const whereConditions = {};
	if (req.query.number)
		whereConditions.MessageTo = { [Op.like]: `%${req.query.number}%` };
	if (req.query.text)
		whereConditions.MessageText = { [Op.like]: `%${req.query.text}%` };
	if (req.query.status) whereConditions.StatusCode = { [Op.in]: status };
	const messages = await MessageLogModel.findAll({
		where: { userId: +req.user.id, ...whereConditions },
		attributes: [
			"Id",
			"MessageTo",
			"MessageText",
			"MessageParts",
			"SendTime",
			"StatusCode",
		],
		offset: page * limit,
		limit,
		order: [["Id", "DESC"]],
		raw: true,
	});

	const total = await MessageLogModel.count({
		where: { userId: +req.user.id, ...whereConditions },
	});

	res.status(200).json({
		state: "success",
		messages,
		total,
		statusCode: 200,
	});
});
exports.getStatistics = catchAsync(async (req, res, next) => {
	const MessageLogModel = getModel("2025", "messageLog");
	const statistics = await MessageLogModel.findAll({
		attributes: [
			"statusCode",
			[
				MessageLogModel.sequelize.fn(
					"COUNT",
					MessageLogModel.sequelize.col("statusCode")
				),
				"count",
			],
		],
		where: { userId: +req.user.id },
		group: ["statusCode"],
		raw: true,
	});

	res.status(200).json({
		state: "success",
		statistics,
		statusCode: 200,
	});
});

exports.getBalance = catchAsync(async (req, res, next) => {
	const UserModel = getModel("2025", "user");
	const PaymentModel = getModel("2025", "payment");
	const MessageLogModel = getModel("2025", "messageLog");
	const data = await UserModel.findByPk(req.user.id, {
		raw: true,
		attributes: [
			"balance",
			"expiry_date",
			"plane",
			"price_per_msg",
			"otp_price_per_msg",
		],
	});

	if (data.plane === "postpaid") {
		// Calculate total cost using price from each message log
		const messages = await MessageLogModel.findAll({
			where: {
				userId: req.user.id,
				StatusCode: { [Op.in]: [301, 201, 200] },
			},
			attributes: ["MessageParts", "price"],
			raw: true,
		});

		let totalParts = 0;
		let totalValue = 0;

		messages.forEach((message) => {
			totalParts += message.MessageParts;
			// Use price from log if available, otherwise fallback to user's default price
			const messagePrice = message.price || data.price_per_msg;
			totalValue += message.MessageParts * messagePrice;
		});

		const payments = await PaymentModel.sum("amount", {
			where: { user_id: req.user.id },
		});

		data.messagesAvailable = data.balance;
		data.unpaidAmount = (totalValue || 0) - (payments || 0);
		data.payments = payments || 0;
		data.totalDue = totalValue;
		data.totalParts = totalParts;
	}
	res.status(200).json({
		state: "success",
		data,
		statusCode: 200,
	});
});

exports.addMessages = catchAsync(async (req, res, next) => {
	const MessageOutModel = getModel("2025", "messageOut");
	const UserModel = getModel("2025", "user");

	// Validate all phone numbers first
	const invalidNumbers = [];
	req.body.messages.forEach((message, index) => {
		try {
			// Check if phone number is in international format (starts with +)
			if (!message.phone_number.startsWith("+")) {
				invalidNumbers.push({
					index,
					number: message.phone_number,
					error: "رقم الهاتف يجب أن يبدأ بـ + متبوعاً برمز الدولة",
				});
				return;
			}

			// Validate phone number format
			if (!isValidPhoneNumber(message.phone_number)) {
				invalidNumbers.push({
					index,
					number: message.phone_number,
					error: "رقم الهاتف غير صالح أو صيغته غير صحيحة",
				});
				return;
			}

			// Parse to get country code
			const phoneNumber = parsePhoneNumber(message.phone_number);
			if (!phoneNumber) {
				invalidNumbers.push({
					index,
					number: message.phone_number,
					error: "تعذر التحقق من رقم الهاتف",
				});
			}
		} catch (error) {
			invalidNumbers.push({
				index,
				number: message.phone_number,
				error: "رقم الهاتف غير صالح",
			});
		}
	});

	// If there are invalid numbers, return error
	if (invalidNumbers.length > 0) {
		return next(
			new AppError(
				`أرقام هواتف غير صالحة: ${invalidNumbers
					.map((n) => n.number)
					.join(", ")}`,
				400
			)
		);
	}

	// Get user to determine pricing
	const user = await UserModel.findByPk(req.user.id);
	if (!user) {
		return next(new AppError("المستخدم غير موجود", 404));
	}

	const messagesArr = req.body.messages.map((message) => {
		const isOtp = message.is_otp ? 1 : 0;

		// Check if phone number is international (not starting with +967)
		const isInternational = !message.phone_number.startsWith("+967");

		// Determine price based on destination and message type
		let price;
		if (isInternational) {
			// International message
			if (isOtp) {
				// International OTP: use international_otp_msg_price, fallback to international_msg_price, then otp_price_per_msg
				price =
					user.international_otp_msg_price ||
					user.international_msg_price ||
					user.otp_price_per_msg ||
					user.price_per_msg;
			} else {
				// International regular: use international_msg_price, fallback to price_per_msg
				price = user.international_msg_price || user.price_per_msg;
			}
		} else {
			// Domestic message (+967)
			if (isOtp) {
				// Domestic OTP: use otp_price_per_msg, fallback to price_per_msg
				price = user.otp_price_per_msg || user.price_per_msg;
			} else {
				// Domestic regular: use price_per_msg
				price = user.price_per_msg;
			}
		}

		const priority = isOtp ? 5 : 1; // Higher priority for OTP

		return {
			MessageTo: message.phone_number,
			MessageText: message.body,
			UserId: req.user.id,
			MessageParts: countMessageParts(message.body),
			is_otp: isOtp,
			price: price,
			Priority: priority,
		};
	});

	// Disable returning to avoid OUTPUT clause conflict with triggers
	await MessageOutModel.bulkCreate(messagesArr, { returning: false });

	// Send WhatsApp messages if user has an active session
	const userId = String(req.user.id);
	const whatsappResults = {
		sent: 0,
		failed: 0,
		errors: [],
	};

	if (isConnected(userId)) {
		console.log(
			`[SMS Controller] User ${userId} has active WhatsApp session, sending messages...`
		);

		// Send WhatsApp messages
		for (const message of req.body.messages) {
			try {
				// Format phone number for WhatsApp (remove + and add @s.whatsapp.net)
				const formattedNumber = `${message.phone_number.replace(
					"+",
					""
				)}@s.whatsapp.net`;

				await sendMessage(userId, formattedNumber, message.body);
				whatsappResults.sent++;
				console.log(
					`[SMS Controller] ✅ WhatsApp message sent to ${message.phone_number}`
				);
			} catch (error) {
				whatsappResults.failed++;
				whatsappResults.errors.push({
					number: message.phone_number,
					error: error.message,
				});
				console.error(
					`[SMS Controller] ❌ Failed to send WhatsApp to ${message.phone_number}:`,
					error.message
				);
			}
		}
	} else {
		console.log(
			`[SMS Controller] User ${userId} has no active WhatsApp session, skipping WhatsApp messages`
		);
	}

	res.status(200).json({
		state: "success",
		statusCode: 200,
		sms: {
			queued: messagesArr.length,
		},
		whatsapp: {
			sent: whatsappResults.sent,
			failed: whatsappResults.failed,
			errors:
				whatsappResults.errors.length > 0 ? whatsappResults.errors : undefined,
		},
	});
});

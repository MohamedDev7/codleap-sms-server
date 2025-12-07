const catchAsync = require("../utils/catchAsync");
const { getModel } = require("../utils/modelSelect");
const otpGenerator = require("otp-generator");
const countMessageParts = require("../utils/countMessageParts");
const AppError = require("../utils/appError");
const { parsePhoneNumber, isValidPhoneNumber } = require("libphonenumber-js");

exports.generateOTP = catchAsync(async (req, res, next) => {
	const { phone_number, length, duration } = req.body;

	// Validate phone number format
	try {
		// Check if phone number is in international format (starts with +)
		if (!phone_number.startsWith("+")) {
			return next(
				new AppError("رقم الهاتف يجب أن يبدأ بـ + متبوعاً برمز الدولة", 400)
			);
		}

		// Validate phone number format
		if (!isValidPhoneNumber(phone_number)) {
			return next(new AppError("رقم الهاتف غير صالح أو صيغته غير صحيحة", 400));
		}

		// Parse to get country code
		const phoneNumber = parsePhoneNumber(phone_number);
		if (!phoneNumber) {
			return next(new AppError("تعذر التحقق من رقم الهاتف", 400));
		}
	} catch (error) {
		return next(new AppError("رقم الهاتف غير صالح", 400));
	}

	const otp = otpGenerator.generate(length, {
		upperCaseAlphabets: false,
		lowerCaseAlphabets: false,
		specialChars: false,
	});

	const expiresAtISO = new Date(Date.now() + +duration * 1000);
	const createdAtISO = new Date();
	const { sequelizeSMS } = require("../connection");

	// Get user to determine OTP pricing
	const UserModel = getModel("2025", "user");
	const user = await UserModel.findByPk(req.user.id);
	if (!user) {
		return next(new AppError("المستخدم غير موجود", 404));
	}

	// Use raw query to bypass Sequelize's OUTPUT clause completely
	await sequelizeSMS.query(
		`INSERT INTO otp (otp, phoneNumber, expiresAt, createdAt)
		 VALUES (:otp, :phoneNumber, :expiresAt, :createdAt)`,
		{
			replacements: {
				otp,
				phoneNumber: phone_number,
				expiresAt: expiresAtISO,
				createdAt: createdAtISO,
			},
			type: sequelizeSMS.QueryTypes.INSERT,
		}
	);

	// Use raw query for MessageOut as well to avoid trigger issues
	const messageText = `رمز التحقق الخاص بك هو  ${otp}`;
	const messageParts = countMessageParts(messageText);

	// Check if phone number is international (not starting with +967)
	const isInternational = !phone_number.startsWith("+967");

	// Determine OTP price based on destination
	let otpPrice;
	if (isInternational) {
		// International OTP: use international_otp_msg_price, fallback to international_msg_price, then otp_price_per_msg
		otpPrice =
			user.international_otp_msg_price ||
			user.international_msg_price ||
			user.otp_price_per_msg ||
			user.price_per_msg;
	} else {
		// Domestic OTP (+967): use otp_price_per_msg, fallback to price_per_msg
		otpPrice = user.otp_price_per_msg || user.price_per_msg;
	}

	await sequelizeSMS.query(
		`INSERT INTO MessageOut (MessageTo, MessageText, UserId, MessageParts, is_otp, price, Priority)
		 VALUES (:MessageTo, :MessageText, :UserId, :MessageParts, :is_otp, :price, :Priority)`,
		{
			replacements: {
				MessageTo: phone_number,
				MessageText: messageText,
				UserId: req.user.id,
				MessageParts: messageParts,
				is_otp: 1,
				price: otpPrice,
				Priority: 5, // Higher priority for OTP
			},
			type: sequelizeSMS.QueryTypes.INSERT,
		}
	);

	res.status(200).json({
		state: "success",
		statusCode: 200,
	});
});
exports.verifyOTP = catchAsync(async (req, res, next) => {
	const { otp, phone_number } = req.body;
	const OtpModel = getModel("2025", "otp");
	const otpData = await OtpModel.findOne({
		where: { otp, phoneNumber: phone_number },
		raw: true,
	});
	if (!otpData) return next(new AppError("رمز التحقق غير صالح", 400));
	if (otpData.usedAt)
		return next(new AppError("رمز التحقق مستخدم من قبل", 400));
	if (otpData.expiresAt < new Date())
		return next(new AppError("رمز التحقق منتهي الصلاحية", 400));
	await OtpModel.update({ usedAt: new Date() }, { where: { Id: otpData.Id } });
	res.status(200).json({
		state: "success",
		statusCode: 200,
	});
});

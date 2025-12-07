const bcrypt = require("bcryptjs");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { getModel } = require("../utils/modelSelect");

// Get all users (Admin only)
exports.getAllUsers = catchAsync(async (req, res, next) => {
	// Double-check admin status before executing query
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("غير مصرح لك بالوصول إلى هذه البيانات", 403));
	}
	const UserModel = getModel(req.headers["x-year"], "user");
	const page = parseInt(req.query.page) || 1;
	const limit = parseInt(req.query.limit) || 10;
	const offset = (page - 1) * limit;

	// Get users with pagination
	const { count, rows: users } = await UserModel.findAndCountAll({
		attributes: { exclude: ["password"] }, // Exclude password from results
		limit,
		offset,
		order: [["id", "DESC"]],
	});

	res.status(200).json({
		state: "success",
		statusCode: 200,
		results: users.length,
		totalUsers: count,
		totalPages: Math.ceil(count / limit),
		currentPage: page,
		users,
	});
});

// Get single user by ID (Admin only)
exports.getUser = catchAsync(async (req, res, next) => {
	// Double-check admin status before executing query
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("غير مصرح لك بالوصول إلى هذه البيانات", 403));
	}

	const UserModel = getModel(req.headers["x-year"], "user");
	const userId = req.params.id;

	const user = await UserModel.findByPk(userId, {
		attributes: { exclude: ["password"] },
	});

	if (!user) {
		return next(new AppError("المستخدم غير موجود", 404));
	}

	res.status(200).json({
		state: "success",
		statusCode: 200,
		user,
	});
});

// Create new user (Admin only)
exports.createUser = catchAsync(async (req, res, next) => {
	// Double-check admin status before executing query
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("غير مصرح لك بتنفيذ هذه العملية", 403));
	}

	const UserModel = getModel(req.headers["x-year"], "user");

	// Check if username already exists
	const existingUser = await UserModel.findOne({
		where: { username: req.body.username },
	});

	if (existingUser) {
		return next(new AppError("اسم المستخدم موجود مسبقاً", 400));
	}

	// Hash password
	const salt = bcrypt.genSaltSync(10);
	const hashedPassword = bcrypt.hashSync(req.body.password, salt);

	// Create user
	await UserModel.create(
		{
			username: req.body.username,
			password: hashedPassword,
			name: req.body.name,
			phone_number: req.body.phone_number,
			balance: req.body.balance || 0,
			expiry_date: req.body.expiry_date,
			price_per_msg: req.body.price_per_msg || 0,
			otp_price_per_msg:
				req.body.otp_price_per_msg || req.body.price_per_msg || 0,
			international_msg_price:
				req.body.international_msg_price || req.body.price_per_msg || 0,
			international_otp_msg_price:
				req.body.international_otp_msg_price ||
				req.body.international_msg_price ||
				req.body.otp_price_per_msg ||
				0,
			plane: req.body.plane || "basic",
			is_admin: req.body.is_admin || false,
		},
		{ returning: false }
	);

	res.status(201).json({
		state: "success",
		statusCode: 201,
		message: "تم إنشاء المستخدم بنجاح",
	});
});

// Update user (Admin only)
exports.updateUser = catchAsync(async (req, res, next) => {
	// Double-check admin status before executing query
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("غير مصرح لك بتنفيذ هذه العملية", 403));
	}

	const UserModel = getModel(req.headers["x-year"], "user");
	const userId = req.params.id;

	// Find user
	const user = await UserModel.findByPk(userId);

	if (!user) {
		return next(new AppError("المستخدم غير موجود", 404));
	}

	// Prepare update data
	const updateData = {};

	// Only update fields that are provided
	if (req.body.username) updateData.username = req.body.username;
	if (req.body.name) updateData.name = req.body.name;
	if (req.body.phone_number) updateData.phone_number = req.body.phone_number;
	if (req.body.balance !== undefined) updateData.balance = req.body.balance;
	if (req.body.expiry_date) updateData.expiry_date = req.body.expiry_date;
	if (req.body.price_per_msg !== undefined)
		updateData.price_per_msg = req.body.price_per_msg;
	if (req.body.otp_price_per_msg !== undefined)
		updateData.otp_price_per_msg = req.body.otp_price_per_msg;
	if (req.body.international_msg_price !== undefined)
		updateData.international_msg_price = req.body.international_msg_price;
	if (req.body.international_otp_msg_price !== undefined)
		updateData.international_otp_msg_price =
			req.body.international_otp_msg_price;
	if (req.body.plane) updateData.plane = req.body.plane;
	if (req.body.is_admin !== undefined) updateData.is_admin = req.body.is_admin;

	// Hash password if provided
	if (req.body.password) {
		const salt = bcrypt.genSaltSync(10);
		updateData.password = bcrypt.hashSync(req.body.password, salt);
	}

	// Check if username is being changed and if it already exists
	if (req.body.username && req.body.username !== user.username) {
		const existingUser = await UserModel.findOne({
			where: { username: req.body.username },
		});
		if (existingUser) {
			return next(new AppError("اسم المستخدم موجود مسبقاً", 400));
		}
	}

	// Update user
	await user.update(updateData, { returning: false });

	res.status(200).json({
		state: "success",
		statusCode: 200,
		message: "تم تحديث المستخدم بنجاح",
	});
});

// Delete user (Admin only)
exports.deleteUser = catchAsync(async (req, res, next) => {
	// Double-check admin status before executing query
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("غير مصرح لك بتنفيذ هذه العملية", 403));
	}

	const UserModel = getModel(req.headers["x-year"], "user");
	const userId = req.params.id;

	// Prevent admin from deleting themselves
	if (parseInt(userId) === req.user.id) {
		return next(new AppError("لا يمكنك حذف حسابك الخاص", 400));
	}

	// Find user
	const user = await UserModel.findByPk(userId);

	if (!user) {
		return next(new AppError("المستخدم غير موجود", 404));
	}

	// Delete user
	await user.destroy();

	res.status(200).json({
		state: "success",
		statusCode: 200,
		message: "تم حذف المستخدم بنجاح",
	});
});

// Update user balance (Admin only)
exports.updateBalance = catchAsync(async (req, res, next) => {
	// Double-check admin status before executing query
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("غير مصرح لك بتنفيذ هذه العملية", 403));
	}

	const UserModel = getModel(req.headers["x-year"], "user");
	const userId = req.params.id;
	const { balance, operation } = req.body; // operation: 'set', 'add', 'subtract'

	if (!balance && balance !== 0) {
		return next(new AppError("يرجى تحديد الرصيد", 400));
	}

	// Find user
	const user = await UserModel.findByPk(userId);

	if (!user) {
		return next(new AppError("المستخدم غير موجود", 404));
	}

	let newBalance;
	if (operation === "add") {
		newBalance = user.balance + parseInt(balance);
	} else if (operation === "subtract") {
		newBalance = user.balance - parseInt(balance);
		if (newBalance < 0) {
			return next(new AppError("الرصيد لا يمكن أن يكون سالباً", 400));
		}
	} else {
		// Default: set
		newBalance = parseInt(balance);
	}

	// Update balance
	const oldBalance = user.balance;
	await user.update({ balance: newBalance }, { returning: false });

	res.status(200).json({
		state: "success",
		statusCode: 200,
		message: "تم تحديث الرصيد بنجاح",
		oldBalance,
		newBalance,
	});
});

// Search users (Admin only)
exports.searchUsers = catchAsync(async (req, res, next) => {
	// Double-check admin status before executing query
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("غير مصرح لك بالوصول إلى هذه البيانات", 403));
	}

	const UserModel = getModel(req.headers["x-year"], "user");
	const { query } = req.query;

	if (!query) {
		return next(new AppError("يرجى تحديد كلمة البحث", 400));
	}

	const { Op } = require("sequelize");

	const users = await UserModel.findAll({
		where: {
			[Op.or]: [
				{ username: { [Op.like]: `%${query}%` } },
				{ name: { [Op.like]: `%${query}%` } },
				{ phone_number: { [Op.like]: `%${query}%` } },
			],
		},
		attributes: { exclude: ["password"] },
		limit: 20,
	});

	res.status(200).json({
		state: "success",
		statusCode: 200,
		results: users.length,
		users,
	});
});

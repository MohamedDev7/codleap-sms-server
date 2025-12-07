const { promisify } = require("util");
const db = require("./../connection");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");

const { getModel } = require("../utils/modelSelect");

exports.login = catchAsync(async (req, res, next) => {
	const UserModel = getModel(req.headers["x-year"], "user");
	const user = await UserModel.findOne({
		where: { username: req.body.username },
		raw: true,
	});
	if (!user) return next(new AppError("المستخدم غير موجود", 500));

	const checkPassword = bcrypt.compareSync(req.body.password, user.password);
	if (!checkPassword) return next(new AppError("خطأ في كلمة المرور", 500));
	const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
	const { password, ...others } = user;
	res.status(200).json({
		token,
		status: "good",
		user: others,
	});
});
//to be edited
exports.register = catchAsync(async (req, res, next) => {
	const checkQuery = `SELECT * FROM users WHERE username= ? OR email = ?`;
	const checkValues = [req.body.username, req.body.email];
	const checkRes = await db.query(checkQuery, checkValues);
	if (checkRes.length > 0)
		return next(new AppError("اسم المستخدم أو الايميل موجود مسبقا", 500));
	const salt = bcrypt.genSaltSync(10);
	const hashedPassword = bcrypt.hashSync(req.body.password, salt);
	const q1 =
		"INSERT INTO users (`username`,`password`,`email`,`f_name`,`l_name`,`governorate_id`,`province_id`,`role`) VALUES (?)";
	const values1 = [
		req.body.username,
		hashedPassword,
		req.body.email,
		req.body.f_name,
		req.body.l_name,
		req.body.governorate_id,
		req.body.province_id,
		req.body.role,
	];
	let queryArray = [];
	await db.beginTransactionPromise();
	const data1 = await db.query(q1, [values1]);
	req.body.stations.forEach((el) =>
		queryArray.push(
			db.query(
				`INSERT INTO user_stations (user_id,station_id) VALUES (${data1.insertId},${el})`
			)
		)
	);
	await Promise.all(queryArray);
	await db.commitPromise();
	res.status(200).json({
		state: "success",
	});
});

exports.protect = catchAsync(async (req, res, next) => {
	let token;
	if (
		req.headers.smsauthorization &&
		req.headers.smsauthorization.startsWith("Bearer")
	) {
		token = req.headers.smsauthorization.split(" ")[1];
	}
	if (!token && (!req.query.username || !req.query.password)) {
		return next(new AppError("يرجى تسجيل الدخول مرة اخرى", 401));
	}
	if (token) {
		const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
		// Find the user based on the decoded user id
		const UserModel = getModel(req.headers["x-year"], "user");
		const user = await UserModel.findByPk(decoded.id);
		if (!user) {
			return next(
				new AppError("المستخدم غير موجود، يرجى تسجيل الدخول مرة أخرى", 401)
			);
		}
		// Omitting password field from the user object
		const { password, ...others } = user.toJSON();
		req.user = others;

		next();
	} else {
		const UserModel = getModel(req.headers["x-year"], "user");
		const user = await UserModel.findOne({
			where: { username: req.query.username },
			raw: true,
		});
		if (!user) return next(new AppError("المستخدم غير موجود", 401));
		const checkPassword = bcrypt.compareSync(req.query.password, user.password);
		if (!checkPassword) return next(new AppError("خطأ في كلمة المرور", 401));
		const { password, ...others } = user;
		req.user = others;
		next();
	}
});
// exports.restrictTo = (permission) => {
// 	return async (req, res, next) => {
// 		const q = "SELECT permission FROM permissions WHERE user_id = ?";
// 		const data = await db.query(q, [req.user.id]);
// 		const test = data.map((el) => el.permission);
// 		if (!test.includes(permission)) {
// 			return next(
// 				new AppError(
// 					"عذراً، ليس لديك الصلاحية لتنفيذ هذه العملية.الرجى التواصل مع مدير النظام"
// 				)
// 			);
// 		}
// 		next();
// 	};
// };
exports.restrictTo = (permission) => {
	return catchAsync(async (req, res, next) => {
		const PermissionModel = getModel(req.headers["x-year"], "permission");
		const permissions = await PermissionModel.findAll({
			where: {
				user_id: req.user.id,
			},
		});
		const userPermissions = permissions.map((el) => el.permission);
		if (!userPermissions.includes(permission)) {
			return next(
				new AppError(
					"عذراً، ليس لديك الصلاحية لتنفيذ هذه العملية. الرجاء التواصل مع مدير النظام",
					403
				)
			);
		}
		next();
	});
};

exports.restrictToAdmin = catchAsync(async (req, res, next) => {
	if (!req.user || !req.user.is_admin) {
		return next(new AppError("عذراً، هذه العملية متاحة للمسؤولين فقط", 403));
	}
	next();
});

const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { getModel } = require("../utils/modelSelect");
const { Op } = require("sequelize");
const countMessageParts = require("../utils/countMessageParts");

exports.getPayments = catchAsync(async (req, res, next) => {
	const PaymentModel = getModel("2025", "payment");
	const page = Number(req.query.page) || 0;
	const limit = Number(req.query.limit) || 0;
	// const status = req.query.status ? req.query.status.split(",") : [];
	// const whereConditions = {};
	// if (req.query.number)
	// 	whereConditions.MessageTo = { [Op.like]: `%${req.query.number}%` };
	// if (req.query.text)
	// 	whereConditions.MessageText = { [Op.like]: `%${req.query.text}%` };
	// if (req.query.status) whereConditions.StatusCode = { [Op.in]: status };
	const payments = await PaymentModel.findAll({
		where: { user_id: req.user.id },
		offset: page * limit,
		limit,
		order: [["id", "DESC"]],
		raw: true,
	});

	const total = await PaymentModel.count({
		where: { user_id: req.user.id },
	});

	res.status(200).json({
		state: "success",
		payments,
		total,
		statusCode: 200,
	});
});

// modelSelector.js

const { sequelizeSMS } = require("../connection");
const defineMessageOutModel = require("./../models/messageOutModel ");
const defineUserModel = require("./../models/userModel");
const defineMessageLogModel = require("./../models/messageLogModel");
const defineOtpModel = require("./../models/otpModel");
const defineFrizedBalanceModel = require("./../models/frizedBalance ");
const definePaymentModel = require("./../models/paymentModel");

function initModels(sequelize) {
	const user = defineUserModel(sequelize);
	const messageOut = defineMessageOutModel(sequelize, user);
	const messageLog = defineMessageLogModel(sequelize, user);
	const otp = defineOtpModel(sequelize, user);
	const frizedBalance = defineFrizedBalanceModel(sequelize, user);
	const payment = definePaymentModel(sequelize, user);

	return { messageOut, user, messageLog, otp, frizedBalance, payment };
}

const models = {
	sms: initModels(sequelizeSMS),
};

// /**
//  * Gets a Sequelize model instance based on year and modelName
//  * @param {string} year - e.g., "2024"
//  * @param {string} modelName - e.g., "duesList"
//  * @returns Sequelize Model instance
//  */
function getModel(year, modelName) {
	// const dbKey = year ? `sms-${year}` : "sms";
	const dbKey = "sms";

	if (!models[dbKey]) {
		throw new Error(`Database instance for year '${year}' not configured`);
	}
	if (!models[dbKey][modelName]) {
		throw new Error(`Model '${modelName}' not found for database '${dbKey}'`);
	}
	return models[dbKey][modelName];
}
module.exports = {
	getModel,
};

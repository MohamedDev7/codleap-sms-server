const { DataTypes } = require("sequelize");

function defineOtpModel(sequelize) {
	return sequelize.define(
		"otp",
		{
			otp: DataTypes.STRING,
			phoneNumber: DataTypes.STRING,
			expiresAt: DataTypes.DATE,
			createdAt: DataTypes.DATE,
			usedAt: DataTypes.DATE,
		},
		{
			tableName: "otp",
			freezeTableName: true,
			timestamps: false,
		}
	);
}

module.exports = defineOtpModel;

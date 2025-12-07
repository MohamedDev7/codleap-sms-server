const { DataTypes } = require("sequelize");

function defineUserModel(sequelize) {
	const UserModel = sequelize.define(
		"user",
		{
			balance: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			username: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			password: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			name: {
				type: DataTypes.STRING,
				allowNull: true,
			},
			expiry_date: {
				type: DataTypes.DATEONLY,
				allowNull: true,
			},
			phone_number: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			price_per_msg: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			otp_price_per_msg: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			international_msg_price: {
				type: DataTypes.INTEGER,
				allowNull: true,
			},
			international_otp_msg_price: {
				type: DataTypes.INTEGER,
				allowNull: true,
			},
			plane: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			is_admin: {
				type: DataTypes.BOOLEAN,
				allowNull: false,
			},
		},
		{
			tableName: "users",
			timestamps: false,
			underscored: false, // Changed to false since we're using explicit field mapping
		}
	);
	return UserModel;
}

module.exports = defineUserModel;

const { DataTypes } = require("sequelize");

function definePaymentModel(sequelize, user) {
	const UserModel = sequelize.define(
		"payment",
		{
			user_id: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			date: {
				type: DataTypes.DATEONLY,
				allowNull: false,
			},
			amount: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
			bank: {
				type: DataTypes.STRING,
				allowNull: false,
			},
			payment_id: {
				type: DataTypes.INTEGER,
				allowNull: false,
			},
		},
		{
			timestamps: false,

			underscored: true,
		}
	);
	UserModel.belongsTo(user, { foreignKey: "userId" });

	return UserModel;
}

module.exports = definePaymentModel;

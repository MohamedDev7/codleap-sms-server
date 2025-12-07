const { DataTypes } = require("sequelize");

function defineFrizedBalanceModel(sequelize, user) {
	const FrizedBalance = sequelize.define(
		"frizedBalance",
		{
			userId: DataTypes.INTEGER,
			amount: DataTypes.INTEGER,
			createdAt: DataTypes.DATE,
		},
		{
			tableName: "frizedBalance",
			freezeTableName: true,
			timestamps: false,
		}
	);
	FrizedBalance.belongsTo(user, { foreignKey: "userId" });
	return FrizedBalance;
}
module.exports = defineFrizedBalanceModel;

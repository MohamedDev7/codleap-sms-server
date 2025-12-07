const { DataTypes } = require("sequelize");
function defineMessageOutModel(sequelize) {
	return sequelize.define(
		"MessageOut",
		{
			MessageTo: DataTypes.STRING,
			MessageFrom: DataTypes.STRING,
			MessageText: DataTypes.TEXT,
			MessageType: DataTypes.STRING,
			Gateway: DataTypes.STRING,
			UserId: DataTypes.INTEGER,
			UserInfo: DataTypes.STRING,
			MessageGuid: DataTypes.STRING,
			MessageInfo: DataTypes.STRING,
			Priority: DataTypes.INTEGER,
			Scheduled: DataTypes.DATE,
			ValidityPeriod: DataTypes.INTEGER,
			TLVList: DataTypes.STRING,
			IsRead: DataTypes.BOOLEAN,
			IsSent: DataTypes.BOOLEAN,
			MessageParts: DataTypes.INTEGER,
			is_otp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
			price: { type: DataTypes.INTEGER, allowNull: true },
		},
		{
			tableName: "MessageOut",
			freezeTableName: true,
			timestamps: false,
		}
	);
}
module.exports = defineMessageOutModel;

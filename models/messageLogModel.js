const { DataTypes } = require("sequelize");

function defineMessageLogModel(sequelize) {
	return sequelize.define(
		"MessageLog",
		{
			SendTime: DataTypes.DATE,
			ReceiveTime: DataTypes.DATE,
			StatusCode: DataTypes.INTEGER,
			StatusText: DataTypes.STRING,
			MessageTo: DataTypes.STRING,
			MessageFrom: DataTypes.STRING,
			MessageText: DataTypes.TEXT,
			MessageType: DataTypes.STRING,
			MessageId: DataTypes.INTEGER,
			ErrorCode: DataTypes.STRING,
			ErrorText: DataTypes.TEXT,
			Gateway: DataTypes.STRING,
			MessageParts: DataTypes.INTEGER,
			MessagePDU: DataTypes.TEXT,
			UserId: DataTypes.STRING,
			UserInfo: DataTypes.STRING,
			MessageGuid: DataTypes.STRING,
			MessageInfo: DataTypes.STRING,
			Connector: DataTypes.STRING,
			is_otp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
			price: { type: DataTypes.INTEGER, allowNull: true },
		},
		{
			tableName: "MessageLog",
			freezeTableName: true,
			timestamps: false,
		}
	);
}

module.exports = defineMessageLogModel;

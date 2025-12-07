const { Op } = require("sequelize");
const { getModel } = require("./modelSelect");
const { sequelizeSMS } = require("../connection");
const schedule = require("node-schedule");

schedule.scheduleJob("0 0 * * *", async () => {
	await sequelizeSMS.transaction(async (t) => {
		const UserModel = getModel("2025", "user");
		const FrizedBalance = getModel("2025", "frizedBalance");
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const expiredUsers = await UserModel.findAll({
			where: {
				expiry_date: { [Op.lte]: today },
				balance: { [Op.gt]: 0 },
			},
			transaction: t,
		});

		for (const user of expiredUsers) {
			// Move balance to frozen table
			await FrizedBalance.create(
				{
					userId: user.user_id,
					amount: user.balance,
					createdAt: today,
				},
				{ transaction: t }
			);

			// Set user balance to zero
			await UserModel.update(
				{ balance: 0 },
				{ where: { user_id: user.user_id }, transaction: t }
			);
			const MessageOutModel = getModel("2025", "messageOut");
			await MessageOutModel.create({
				MessageTo: user.phone_number,
				MessageText: `انتهت صلاحية الباقة ${user.balance} رسالة`,
				UserId: 1,
				MessageParts: 1,
			});
		}
	});
});

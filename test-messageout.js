const { sequelizeSMS } = require("./connection");
const { getModel } = require("./utils/modelSelect");

async function testMessageOut() {
	try {
		// Test connection
		await sequelizeSMS.authenticate();
		console.log("✅ Database connected");

		// Get the model
		const MessageOutModel = getModel("2025", "messageOut");

		// Check table structure
		const tableInfo = await sequelizeSMS.query(
			"DESCRIBE MessageOut",
			{ type: sequelizeSMS.QueryTypes.SELECT }
		);
		
		console.log("\n📋 Table Structure:");
		console.table(tableInfo);

		// Try to insert a test message
		console.log("\n🧪 Testing insert...");
		const testMessage = await MessageOutModel.create({
			MessageTo: "1234567890",
			MessageText: "Test message",
			UserId: 1,
			MessageParts: 1,
		});

		console.log("✅ Insert successful!");
		console.log("Created message:", testMessage.toJSON());

		// Clean up - delete the test message
		await testMessage.destroy();
		console.log("🧹 Test message deleted");

		process.exit(0);
	} catch (error) {
		console.error("❌ Error:", error.message);
		console.error("Full error:", error);
		process.exit(1);
	}
}

testMessageOut();


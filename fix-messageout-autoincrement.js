const { sequelizeSMS } = require("./connection");

async function fixAutoIncrement() {
	try {
		await sequelizeSMS.authenticate();
		console.log("✅ Database connected");

		console.log("\n🔧 Adding AUTO_INCREMENT to MessageOut.Id column...");
		
		await sequelizeSMS.query(
			"ALTER TABLE MessageOut MODIFY COLUMN Id INT NOT NULL AUTO_INCREMENT"
		);

		console.log("✅ AUTO_INCREMENT added successfully!");

		// Verify the change
		const tableInfo = await sequelizeSMS.query(
			"DESCRIBE MessageOut",
			{ type: sequelizeSMS.QueryTypes.SELECT }
		);
		
		const idColumn = tableInfo.find(col => col.Field === 'Id');
		console.log("\n📋 Id column info:");
		console.log(idColumn);

		if (idColumn.Extra.includes('auto_increment')) {
			console.log("\n✅ SUCCESS! Id column now has AUTO_INCREMENT");
		} else {
			console.log("\n❌ WARNING: AUTO_INCREMENT not set properly");
		}

		process.exit(0);
	} catch (error) {
		console.error("❌ Error:", error.message);
		console.error("Full error:", error);
		process.exit(1);
	}
}

fixAutoIncrement();


const { sequelizeSMS } = require("./connection");

async function checkTables() {
	try {
		await sequelizeSMS.authenticate();
		console.log("✅ Database connected\n");

		const tables = ["MessageOut", "MessageLog", "otp", "frizedBalance"];

		for (const table of tables) {
			console.log(`\n📋 Table: ${table}`);
			console.log("=".repeat(50));
			
			const tableInfo = await sequelizeSMS.query(
				`DESCRIBE ${table}`,
				{ type: sequelizeSMS.QueryTypes.SELECT }
			);
			
			const idColumn = tableInfo.find(col => col.Field === 'Id');
			
			if (idColumn) {
				console.log(`Field: ${idColumn.Field}`);
				console.log(`Type: ${idColumn.Type}`);
				console.log(`Null: ${idColumn.Null}`);
				console.log(`Key: ${idColumn.Key}`);
				console.log(`Default: ${idColumn.Default}`);
				console.log(`Extra: ${idColumn.Extra}`);
				
				if (idColumn.Extra.includes('auto_increment')) {
					console.log("✅ AUTO_INCREMENT is set");
				} else {
					console.log("❌ AUTO_INCREMENT is NOT set - needs to be fixed!");
					console.log(`\nFix with: ALTER TABLE ${table} MODIFY COLUMN Id INT NOT NULL AUTO_INCREMENT;`);
				}
			} else {
				console.log("❌ No Id column found!");
			}
		}

		process.exit(0);
	} catch (error) {
		console.error("❌ Error:", error.message);
		process.exit(1);
	}
}

checkTables();


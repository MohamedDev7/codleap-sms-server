const { Sequelize } = require("sequelize");
require("mysql2");
const sequelizeSMS = new Sequelize("smsserver", "root", "717252160", {
	host: "localhost",
	dialect: "mysql",
	logging: false,
});
module.exports = {
	sequelizeSMS,
};
// const { Sequelize } = require("sequelize");
// require("mssql");
// const sequelizeSMS = new Sequelize("SMSServer", "mhd", "m717252160.", {
// 	host: "localhost", // Fixed typo: was "lcoalhost"
// 	port: 1433, // Set explicit port instead of env variable
// 	dialect: "mssql",
// 	dialectOptions: {
// 		options: {
// 			encrypt: false, // Set to false for local connections
// 			trustServerCertificate: true, // Add this for local development
// 		},
// 	},
// 	// Disable OUTPUT clause to work with tables that have triggers
// 	returning: false,
// });

// module.exports = {
// 	sequelizeSMS,
// };

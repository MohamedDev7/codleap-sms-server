const express = require("express");
const globalErrorHandler = require("./controllers/errorController");
const smsRouter = require("./routes/smsRoute");
const authRouter = require("./routes/authRoutes");
const authController = require("./controllers/authController");
const otpRouter = require("./routes/otpRoute");
const paymentRouter = require("./routes/paymentRoute");
const whatsappRouter = require("./routes/whatsappRoute");
const userRouter = require("./routes/userRoute");

const cors = require("cors");
const AppError = require("./utils/appError");
const corsOptions = {
	origin: "*",
	// "Access-Control-Allow-Credentials": true,
	// optionSuccessStatus: 200,
	credentials: false,
};

// Get a list of available devices
const app = express();
app.use((req, res, next) => {
	res.header("Access-Control-Allow-Credentials", true);
	next();
});
app.use(cors(corsOptions));
app.use(express.json());
app.use("/api/v1/auth", authRouter);
app.all("/*", authController.protect);
app.use("/api/v1/sms", smsRouter);
app.use("/api/v1/otp", otpRouter);
app.use("/api/v1/payments", paymentRouter);
app.use("/api/v1/whatsapp", whatsappRouter);
app.use("/api/v1/admin/users", userRouter);

app.all("/*", (req, res, next) => {
	next(new AppError(`cant find ${req.originalUrl} on this server`, 404));
});
app.use(globalErrorHandler);
module.exports = app;

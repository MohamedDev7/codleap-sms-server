const express = require("express");
const authController = require("../controllers/authController");
const userController = require("../controllers/userController");

const router = express.Router();

// All routes require authentication and admin privileges
router.use(authController.protect);
router.use(authController.restrictToAdmin);

// User management routes
router
	.route("/")
	.get(userController.getAllUsers) // GET /api/v1/admin/users - Get all users with pagination
	.post(userController.createUser); // POST /api/v1/admin/users - Create new user

router.route("/search").get(userController.searchUsers); // GET /api/v1/admin/users/search?query=xxx - Search users

router
	.route("/:id")
	.get(userController.getUser) // GET /api/v1/admin/users/:id - Get single user
	.patch(userController.updateUser) // PATCH /api/v1/admin/users/:id - Update user
	.delete(userController.deleteUser); // DELETE /api/v1/admin/users/:id - Delete user

router.route("/:id/balance").patch(userController.updateBalance); // PATCH /api/v1/admin/users/:id/balance - Update user balance

module.exports = router;

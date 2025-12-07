# Admin User Management API Documentation

## Overview

This API provides comprehensive user management functionality for administrators. All endpoints require:

1. **Authentication**: Valid JWT token in `smsauthorization` header
2. **Admin Privileges**: User must have `is_admin: true`

## Security Features

- ✅ Double admin check before every database query
- ✅ Password hashing with bcrypt
- ✅ Password excluded from all responses
- ✅ Prevents admin from deleting their own account
- ✅ Username uniqueness validation

---

## Authentication Headers

All requests must include:

```
smsauthorization: Bearer <JWT_TOKEN>
x-year: 2025
```

---

## Endpoints

### 1. Get All Users (Paginated)

**GET** `/api/v1/admin/users`

Get a paginated list of all users.

**Query Parameters:**

- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Example Request:**

```bash
GET /api/v1/admin/users?page=1&limit=10
Headers:
  smsauthorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  x-year: 2025
```

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 200,
	"results": 10,
	"totalUsers": 45,
	"totalPages": 5,
	"currentPage": 1,
	"users": [
		{
			"id": 1,
			"username": "user123",
			"name": "Ahmed Ali",
			"phone_number": "967777123456",
			"balance": 5000,
			"expiry_date": "2025-12-31",
			"user_id": 1,
			"price_per_msg": 10,
			"plane": "premium",
			"is_admin": false
		}
	]
}
```

---

### 2. Get Single User

**GET** `/api/v1/admin/users/:id`

Get detailed information about a specific user.

**URL Parameters:**

- `id`: User ID

**Example Request:**

```bash
GET /api/v1/admin/users/5
Headers:
  smsauthorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  x-year: 2025
```

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 200,
	"user": {
		"id": 5,
		"username": "user123",
		"name": "Ahmed Ali",
		"phone_number": "967777123456",
		"balance": 5000,
		"expiry_date": "2025-12-31",
		"user_id": 5,
		"price_per_msg": 10,
		"plane": "premium",
		"is_admin": false
	}
}
```

---

### 3. Create New User

**POST** `/api/v1/admin/users`

Create a new user account.

**Request Body:**

```json
{
	"username": "newuser",
	"password": "securePassword123",
	"name": "Mohammed Hassan",
	"phone_number": "967777654321",
	"balance": 1000,
	"expiry_date": "2025-12-31",
	"user_id": 10,
	"price_per_msg": 5,
	"plane": "basic",
	"is_admin": false
}
```

**Required Fields:**

- `username` (string)
- `password` (string)
- `name` (string)
- `phone_number` (string)
- `expiry_date` (date: YYYY-MM-DD)
- `user_id` (integer)

**Optional Fields:**

- `balance` (integer, default: 0)
- `price_per_msg` (integer, default: 0)
- `plane` (string, default: "basic")
- `is_admin` (boolean, default: false)

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 201,
	"message": "تم إنشاء المستخدم بنجاح",
	"user": {
		"id": 46,
		"username": "newuser",
		"name": "Mohammed Hassan",
		"phone_number": "967777654321",
		"balance": 1000,
		"expiry_date": "2025-12-31",
		"user_id": 10,
		"price_per_msg": 5,
		"plane": "basic",
		"is_admin": false
	}
}
```

---

### 4. Update User

**PATCH** `/api/v1/admin/users/:id`

Update user information. Only provided fields will be updated.

**URL Parameters:**

- `id`: User ID

**Request Body (all fields optional):**

```json
{
	"username": "updateduser",
	"password": "newPassword123",
	"name": "Updated Name",
	"phone_number": "967777999888",
	"balance": 2000,
	"expiry_date": "2026-12-31",
	"user_id": 15,
	"price_per_msg": 8,
	"plane": "premium",
	"is_admin": true
}
```

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 200,
	"message": "تم تحديث المستخدم بنجاح",
	"user": {
		"id": 5,
		"username": "updateduser",
		"name": "Updated Name",
		"phone_number": "967777999888",
		"balance": 2000,
		"expiry_date": "2026-12-31",
		"user_id": 15,
		"price_per_msg": 8,
		"plane": "premium",
		"is_admin": true
	}
}
```

---

### 5. Delete User

**DELETE** `/api/v1/admin/users/:id`

Delete a user account. Admins cannot delete their own account.

**URL Parameters:**

- `id`: User ID

**Example Request:**

```bash
DELETE /api/v1/admin/users/5
Headers:
  smsauthorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  x-year: 2025
```

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 200,
	"message": "تم حذف المستخدم بنجاح"
}
```

**Error Response (trying to delete self):**

```json
{
	"status": "error",
	"message": "لا يمكنك حذف حسابك الخاص"
}
```

---

### 6. Update User Balance

**PATCH** `/api/v1/admin/users/:id/balance`

Update user balance with different operations.

**URL Parameters:**

- `id`: User ID

**Request Body:**

```json
{
	"balance": 500,
	"operation": "add"
}
```

**Fields:**

- `balance` (required, integer): Amount to add/subtract/set
- `operation` (optional, string): Operation type
  - `"set"` (default): Set balance to exact amount
  - `"add"`: Add amount to current balance
  - `"subtract"`: Subtract amount from current balance

**Example Request (Add Balance):**

```json
{
	"balance": 1000,
	"operation": "add"
}
```

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 200,
	"message": "تم تحديث الرصيد بنجاح",
	"oldBalance": 5000,
	"newBalance": 6000
}
```

**Example Request (Set Balance):**

```json
{
	"balance": 3000,
	"operation": "set"
}
```

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 200,
	"message": "تم تحديث الرصيد بنجاح",
	"oldBalance": 6000,
	"newBalance": 3000
}
```

---

### 7. Search Users

**GET** `/api/v1/admin/users/search`

Search for users by username, name, or phone number.

**Query Parameters:**

- `query` (required): Search term

**Example Request:**

```bash
GET /api/v1/admin/users/search?query=ahmed
Headers:
  smsauthorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  x-year: 2025
```

**Example Response:**

```json
{
	"state": "success",
	"statusCode": 200,
	"results": 3,
	"users": [
		{
			"id": 1,
			"username": "ahmed123",
			"name": "Ahmed Ali",
			"phone_number": "967777123456",
			"balance": 5000,
			"expiry_date": "2025-12-31",
			"user_id": 1,
			"price_per_msg": 10,
			"plane": "premium",
			"is_admin": false
		}
	]
}
```

---

## Error Responses

### 401 Unauthorized

```json
{
	"status": "error",
	"message": "يرجى تسجيل الدخول مرة اخرى"
}
```

### 403 Forbidden

```json
{
	"status": "error",
	"message": "عذراً، هذه العملية مخصصة للمسؤولين فقط"
}
```

### 404 Not Found

```json
{
	"status": "error",
	"message": "المستخدم غير موجود"
}
```

### 400 Bad Request

```json
{
	"status": "error",
	"message": "اسم المستخدم موجود مسبقاً"
}
```

---

## Complete API Summary

| Method | Endpoint                          | Description               |
| ------ | --------------------------------- | ------------------------- |
| GET    | `/api/v1/admin/users`             | Get all users (paginated) |
| GET    | `/api/v1/admin/users/:id`         | Get single user           |
| POST   | `/api/v1/admin/users`             | Create new user           |
| PATCH  | `/api/v1/admin/users/:id`         | Update user               |
| DELETE | `/api/v1/admin/users/:id`         | Delete user               |
| PATCH  | `/api/v1/admin/users/:id/balance` | Update user balance       |
| GET    | `/api/v1/admin/users/search`      | Search users              |

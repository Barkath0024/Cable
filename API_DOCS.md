# CableConnect REST API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require the HTTP header:
```
Authorization: Bearer <jwt_token>
```

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/auth/operators` | Public | List approved cable operators for customer registration |
| `POST` | `/api/auth/register` | Public | Register a new `customer` or `operator` (operators start as `pending`) |
| `POST` | `/api/auth/login` | Public | Authenticate via `email` or `mobile` + `password`; returns JWT & profile |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile & role details |
| `POST` | `/api/auth/forgot-password` | Public | Request a 6-character password reset code |
| `POST` | `/api/auth/reset-password` | Public | Reset password using `identifier`, `resetCode`, and `newPassword` |

---

## 2. Customer Portal (`/api/customer`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/customer/dashboard` | Customer | Connection details, current subscription, selected channels, recent payments, active complaints |
| `PUT` | `/api/customer/profile` | Customer | Update customer address, area, city, pincode, or STB number |

---

## 3. Channels & Packages (`/api/channels`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/channels/categories` | Public | List all 9 TV channel categories |
| `GET` | `/api/channels/catalog` | Customer | List active channels & packages scoped strictly to customer's assigned operator |
| `GET` | `/api/channels/operator` | Operator | List all channels managed by logged-in operator |
| `POST` | `/api/channels/operator` | Operator | Create channel (`multipart/form-data`, optional `logo` image) |
| `PUT` | `/api/channels/operator/:id` | Operator | Update channel price, category, quality, or logo |
| `PATCH` | `/api/channels/operator/:id/toggle` | Operator | Activate or deactivate a channel |
| `GET` | `/api/channels/packages/operator` | Operator | List operator's channel packages |
| `POST` | `/api/channels/packages/operator` | Operator | Create channel package (`name`, `packagePrice`, `channelIds[]`) |
| `PUT` | `/api/channels/packages/operator/:id` | Operator | Update package metadata or channel list |
| `PATCH` | `/api/channels/packages/operator/:id/toggle` | Operator | Activate or deactivate a package |

---

## 4. Subscriptions (`/api/subscriptions`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/subscriptions/preview` | Customer | Calculate authoritative server-side pricing (`packageId`, `channelIds[]`) with deduplication, NCF & GST |
| `POST` | `/api/subscriptions` | Customer | Save or update unpaid subscription & deduplicated `subscription_channels` |
| `GET` | `/api/subscriptions/my` | Customer | List customer subscriptions & channel items |

---

## 5. Online Payments & PDF Receipts (`/api/payments`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/payments/create-order` | Customer | Create Razorpay test order (or signed Sandbox order) from DB subscription total |
| `POST` | `/api/payments/sandbox-simulate` | Customer | Generate HMAC-SHA256 signed test payload in Sandbox Simulator mode |
| `POST` | `/api/payments/verify` | Customer | Verify HMAC-SHA256 signature (`order_id\|payment_id`), prevent duplicates, record payment, queue STB activation |
| `GET` | `/api/payments/my` | Customer | List customer transactions |
| `GET` | `/api/payments/:id/receipt` | Customer / Operator / Super Admin | Download itemized PDF payment receipt |

---

## 6. Complaints & Technician Dispatch (`/api/complaints`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/complaints` | Customer | Submit complaint (`multipart/form-data`, up to 3 image `attachments`), auto-generates `TKT-...` ID |
| `GET` | `/api/complaints/my` | Customer | List customer complaints with attachments, technician assignments & replies |
| `GET` | `/api/complaints/operator` | Operator | List complaints routed to the operator (supports `status`, `category`, `search`) |
| `POST` | `/api/complaints/:id/assign` | Operator | Assign field technician (`technicianName`, `technicianPhone`, `visitScheduledAt`, `assignmentNotes`) |
| `PATCH` | `/api/complaints/:id/status` | Operator | Update status (`Submitted`, `Assigned`, `In Progress`, `Resolved`, `Closed`), reply, and resolution notes |

---

## 7. Cable Operator Console (`/api/operator`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/operator/dashboard` | Operator | Operator KPIs, revenue chart series, complaints breakdown, recent payments |
| `GET` | `/api/operator/customers` | Operator | List/search customers assigned to operator |
| `POST` | `/api/operator/customers` | Operator | Add new customer and assign to operator |
| `PUT` | `/api/operator/customers/:id` | Operator | Edit customer contact, STB, address, or status |
| `GET` | `/api/operator/customers/:id` | Operator | 360-degree view: connection, selected channels, payments, complaints |
| `GET` | `/api/operator/payments` | Operator | Filterable transactions & pending customer payments |
| `GET` | `/api/operator/payments/export` | Operator | Export filtered payments to CSV |
| `GET` | `/api/operator/subscriptions` | Operator | List subscriptions & STB activation queue |
| `POST` | `/api/operator/subscriptions/:id/activate` | Operator | Confirm & activate paid subscription on customer's Set-Top Box (CAS workflow) |

---

## 8. Super Admin Console (`/api/admin`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | Super Admin | Platform-wide KPIs, monthly revenue growth, operator revenue leaderboard |
| `GET` | `/api/admin/operators` | Super Admin | List all operators (filter by `pending`, `approved`, `rejected`, `suspended`) |
| `PATCH` | `/api/admin/operators/:id` | Super Admin | Approve/reject/suspend operator and toggle operator permissions & NCF |
| `GET` | `/api/admin/customers` | Super Admin | List all platform customers |
| `PATCH` | `/api/admin/users/:userId/toggle-active` | Super Admin | Activate or suspend a user account |
| `GET` | `/api/admin/transactions` | Super Admin | Monitor all platform transactions |
| `GET` | `/api/admin/complaints` | Super Admin | Monitor all platform complaints |
| `GET` | `/api/admin/settings` | Super Admin | Fetch global platform settings (`gst_percent`, `default_ncf_fee`, `cas_mode`, etc.) |
| `PUT` | `/api/admin/settings` | Super Admin | Update global platform settings |

---

## 9. Notifications (`/api/notifications`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | Fetch recent in-app notifications & unread count |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark one notification as read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all notifications as read |

# Auth Portal

A complete, professional full-stack authentication portal built with **HTML/CSS/JavaScript**, **Node.js + Express**, and a **MySQL** database. It is a real working app — not a UI mockup — with secure sessions, password hashing, password reset via secure tokens, profile management, and a users CRUD admin page.

---

## 1. Project overview

Auth Portal provides everything a production-style auth flow needs:

- **Signup** with full name, email, country + phone (validated to E.164), and a strong password.
- **Login / Logout** using **JWT stored in an httpOnly cookie**.
- **Forgot / Reset password** using secure random tokens (hashed in the DB) that expire after 15 minutes.
- **Dashboard** (protected) showing the logged-in user's details.
- **Profile** page (protected) to view and update account info.
- **Users CRUD** page (protected) demonstrating `SELECT`, `INSERT`, `UPDATE`, `DELETE`.
- **Frontend + backend validation**, clear field-level errors, and success alerts.
- Security: `helmet`, safe CORS, rate limiting, bcrypt password hashing, parameterized SQL only.

---

## 2. Technologies used

**Frontend:** HTML5, CSS3 (responsive, no framework), vanilla JavaScript (`fetch`).

**Backend:** Node.js, Express.js.

**Database:** MySQL (local — MySQL Community Server / MAMP / XAMPP).

**Key packages:** `express`, `mysql2`, `bcrypt`, `jsonwebtoken`, `dotenv`, `cors`, `helmet`, `express-rate-limit`, `cookie-parser`, `libphonenumber-js`, `nodemailer`, plus Node's built-in `crypto`.

---

## 3. Folder structure

```
auth-portal/
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── config/db.js
│   ├── routes/         auth.routes.js, profile.routes.js, users.routes.js
│   ├── controllers/    auth.controller.js, profile.controller.js, users.controller.js
│   ├── middleware/     auth.middleware.js, error.middleware.js, validators.js
│   └── utils/          passwordRules.js, phoneRules.js, token.js, email.js
├── frontend/
│   ├── index.html  signup.html  login.html  forgot-password.html
│   ├── reset-password.html  dashboard.html  profile.html  users.html
│   ├── css/style.css
│   └── js/            api.js, validation.js, auth.js, dashboard.js, profile.js, users.js
├── database/
│   ├── schema.sql
│   └── seed.sql
├── .gitignore
└── README.md
```

---

## 4. Install MySQL locally on Mac

Pick **one** option:

### Option A — Homebrew (recommended)
```bash
brew install mysql
brew services start mysql      # starts MySQL and keeps it running
mysql_secure_installation      # optional: set a root password
```
By default the user is `root` with an empty password (matching `.env.example`). If you set a password, update `DB_PASSWORD` in your `.env`.

### Option B — MAMP / XAMPP
- Install MAMP (https://www.mamp.info) or XAMPP, then start MySQL from its dashboard.
- MAMP default port is often **8889** (not 3306). If so, add `DB_PORT=8889` to your `.env`.
- MAMP default credentials: user `root`, password `root`.

### Option C — MySQL Community Server
Download from https://dev.mysql.com/downloads/mysql/, install, and start it from **System Settings → MySQL**.

Verify MySQL is reachable:
```bash
mysql -u root -p -e "SELECT VERSION();"
```

---

## 5. Create the database

The `schema.sql` file creates the database automatically, but you can also create it manually:
```sql
CREATE DATABASE auth_portal;
```

---

## 6. Run schema.sql

From the project root:
```bash
mysql -u root -p < database/schema.sql
```
This creates the `auth_portal` database, the `users` table, and the indexes.

> If your MySQL has no password, you can drop `-p`. For MAMP on port 8889: `mysql -u root -p -P 8889 -h 127.0.0.1 < database/schema.sql`.

---

## 7. Run seed.sql

```bash
mysql -u root -p < database/seed.sql
```
This inserts one demo user (password stored as a bcrypt hash).

---

## 8. Configure backend/.env

```bash
cd backend
cp .env.example .env
```
Then open `.env` and adjust as needed. Defaults work for a Homebrew MySQL with an empty root password.

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://127.0.0.1:5500
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=auth_portal
JWT_SECRET=replace_with_long_random_secret   # set a long random string!
JWT_EXPIRES_IN=1d
COOKIE_NAME=auth_token
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Auth Portal <no-reply@example.com>"
```

**Important:** set `JWT_SECRET` to a long random value. You can generate one with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
> SMTP is optional. If left blank, password reset links are printed to the backend terminal.

---

## 8b. Configure SMTP for real password-reset emails (optional)

By default (blank SMTP vars) the **Forgot Password** flow prints the reset link to the backend terminal — no setup needed. To send **real emails** to users on any provider (Gmail, Hotmail/Outlook, Yahoo, university, company addresses, …), configure **one** SMTP sender account in `backend/.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=youraddress@gmail.com
SMTP_PASS=your_app_password        # NOT your normal password
SMTP_FROM="Auth Portal <youraddress@gmail.com>"
# SMTP_SECURE=                     # optional: leave blank (auto: true for port 465)
```

That single sender delivers reset emails to recipients on **all** providers — the recipient's email host doesn't matter.

**Gmail (recommended, free):**
1. Enable **2-Step Verification** on your Google account.
2. Go to **Google Account → Security → App passwords**, generate a password for "Mail".
3. Put that 16-character value in `SMTP_PASS` (remove spaces), and your Gmail address in `SMTP_USER` / `SMTP_FROM`.
4. Use `SMTP_HOST=smtp.gmail.com` and `SMTP_PORT=587`.

**Outlook / Hotmail:** `SMTP_HOST=smtp.office365.com`, `SMTP_PORT=587`.
**Yahoo:** `SMTP_HOST=smtp.mail.yahoo.com`, `SMTP_PORT=465` (uses an app password too).

> Tip: `SMTP_FROM` should match `SMTP_USER` — Gmail/Outlook/Yahoo reject a "From" that isn't the authenticated account.

On startup the backend logs whether email is ready:
- `[email] SMTP ready (...) — reset emails will be sent.`
- or `[email] SMTP not configured — password reset links will be printed to this terminal (dev mode).`

Restart the backend after editing `.env`.

---

## 9. Install backend dependencies

```bash
cd backend
npm install
```

---

## 10. Start the backend

```bash
npm run dev        # auto-reload with nodemon
# or
npm start          # plain node
```
You should see:
```
[db] Connected to MySQL database "auth_portal" on localhost
[server] Auth Portal API running at http://localhost:5000
```

---

## 11. Open the frontend

Use the **VS Code Live Server** extension:
1. Install "Live Server" by Ritwick Dey in VS Code.
2. Right-click `frontend/index.html` (or `frontend/login.html`) → **Open with Live Server**.
3. It opens at `http://127.0.0.1:5500/...`.

> The frontend **must** be served from `http://127.0.0.1:5500` so it matches `FRONTEND_URL` and CORS/cookies work. If Live Server uses a different port, update `FRONTEND_URL` in `.env` and restart the backend.

---

## 12. Backend URL

The backend API runs on: **http://localhost:5000**

---

## 13. Frontend URL

The frontend runs on: **http://127.0.0.1:5500**

---

## 14. Demo user credentials

| Field    | Value                  |
|----------|------------------------|
| Email    | `demo@authportal.com`  |
| Password | `Demo@1234`            |

(The password is stored as a bcrypt hash in the database, never as plain text.)

---

## 15. API documentation

Base URL: `http://localhost:5000/api`

All protected routes require the auth cookie (set automatically on login). All responses are JSON of the form `{ success, message, ... }`. Validation errors come back as `{ success: false, message, errors: { field: "msg" } }`.

### Auth
| Method | Endpoint                     | Auth | Body |
|--------|------------------------------|------|------|
| POST   | `/api/auth/signup`           | No   | `fullName, email, country, countryCode, phoneNumber, password, confirmPassword` |
| POST   | `/api/auth/login`            | No   | `email, password` |
| POST   | `/api/auth/logout`           | No   | — |
| POST   | `/api/auth/forgot-password`  | No   | `email` |
| POST   | `/api/auth/reset-password`   | No   | `token, password, confirmPassword` |
| GET    | `/api/auth/me`               | Yes  | — |

### Profile
| Method | Endpoint        | Auth | Body |
|--------|-----------------|------|------|
| GET    | `/api/profile`  | Yes  | — |
| PUT    | `/api/profile`  | Yes  | `fullName, email, country, countryCode, phoneNumber` |

### Users (CRUD)
| Method | Endpoint            | Auth | Body |
|--------|---------------------|------|------|
| GET    | `/api/users`        | Yes  | — |
| POST   | `/api/users`        | Yes  | `fullName, email, country, countryCode, phoneNumber, password` |
| PUT    | `/api/users/:id`    | Yes  | same as POST; `password` optional |
| DELETE | `/api/users/:id`    | Yes  | — |

### Meta
| Method | Endpoint          | Description |
|--------|-------------------|-------------|
| GET    | `/api/health`     | Health check |
| GET    | `/api/countries`  | Supported countries + dial codes |

`country` may be sent as an ISO code (e.g. `LB`) or country name. The backend validates the phone with `libphonenumber-js` and stores it in E.164 format.

---

## 16. Troubleshooting

**MySQL connection failed**
- Make sure MySQL is running (`brew services list` or the MAMP/XAMPP dashboard).
- Check `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` in `.env`.
- MAMP users: add `DB_PORT=8889` and use `DB_HOST=127.0.0.1`.
- Confirm the DB exists: `mysql -u root -p -e "SHOW DATABASES;"`.

**Port already in use (5000)**
- Find it: `lsof -i :5000` then `kill -9 <PID>`.
- Or change `PORT` in `.env` and update `API_BASE` in `frontend/js/api.js`.

**CORS issue**
- The frontend origin must equal `FRONTEND_URL` in `.env` (`http://127.0.0.1:5500`).
- Use Live Server (don't open the HTML files via `file://`).
- Restart the backend after changing `.env`.

**Forgot password email not sending**
- SMTP is optional. With blank SMTP vars, the reset link is printed in the backend terminal — copy it into your browser.
- To send real emails, configure SMTP (see **§8b**) and restart. Check the startup log for `[email] SMTP ready` vs a connection error.
- Gmail/Outlook/Yahoo require an **App Password**, not your normal password (2-Step Verification must be on).
- If auth fails with `Invalid login`, regenerate the app password and ensure `SMTP_FROM` matches `SMTP_USER`.
- If sending fails at request time, the backend logs the error and prints the reset link to the terminal as a fallback, so the flow still works.

**Reset token expired**
- Tokens are valid for 15 minutes. Request a new link from the Forgot Password page.

**Cookies not set / always logged out**
- Ensure you're on `http://127.0.0.1:5500` and the backend on `http://localhost:5000`.
- The browser must allow cookies; in dev the cookie is `sameSite=lax`, not `secure`.

---

## 17. How to test

1. **Signup** — open `signup.html`, fill the form (try a Lebanon `+961` number like `70123456`), submit → redirected to login with a success message.
2. **Login** — log in with the demo user (`demo@authportal.com` / `Demo@1234`) or your new account → redirected to the dashboard.
3. **Logout** — click Logout in the navbar → redirected to login; visiting `dashboard.html` again redirects you back to login.
4. **Forgot password** — open `forgot-password.html`, enter the demo email → check the backend terminal for the reset link.
5. **Reset password** — open the printed link, set a new strong password → redirected to login; log in with the new password.
6. **Edit profile** — go to `profile.html`, change your name/phone, save → success alert.
7. **CRUD users** — go to `users.html`, add a user, edit it, delete it (with confirmation). Note: you cannot delete the account you're logged in as.

---

# 📱 Mobile App (Flutter)

A native mobile version of Auth Portal lives in **`mobile_app/`** and connects to the **same** Node.js backend and MySQL database as the web app. The web app keeps using cookies; the mobile app uses **JWT Bearer tokens**.

## How auth works (web + mobile together)
- **Web** → logs in, backend sets an `httpOnly` cookie (unchanged).
- **Mobile** → logs in/signs up, backend **also returns a `token`** in the JSON body. The app stores it with `flutter_secure_storage` and sends `Authorization: Bearer <token>` on every request.
- The protected-route middleware accepts **either** the Bearer header (mobile) **or** the cookie (web), so nothing on the web side changed.

## Mobile screens
Splash (auth gate) · Login · Signup (country dropdown + live password checklist) · Forgot password · Reset password (paste token from email) · Dashboard · Profile (view/update) · Users CRUD (add/edit/delete).

## Prerequisites
- Flutter SDK installed (`flutter doctor` should be happy).
- For **Android**: Android Studio + an Android emulator (or a real device).
- For **iOS**: a Mac with **Xcode** installed (the `ios/` folder is generated by Flutter once Xcode is present — see note below).

## Run it

**1) Start MySQL (MAMP / phpMyAdmin)** and make sure the `auth_portal` database exists (see the setup sections above).

**2) Start the backend:**
```bash
cd backend
npm run dev          # API on http://localhost:5001
```

**3) Run the Flutter app:**
```bash
cd mobile_app
flutter pub get
flutter run          # pick your emulator/device when prompted
```

## Change the API base URL  ← IMPORTANT
Edit **`mobile_app/lib/core/api_config.dart`** → the `baseUrl` constant. The right value depends on where the app runs (the backend is on port **5001**, all routes under `/api`):

| Running on…              | `baseUrl`                              |
|--------------------------|----------------------------------------|
| **Android emulator**     | `http://10.0.2.2:5001/api` *(default)* |
| **iOS Simulator**        | `http://127.0.0.1:5001/api`            |
| **Real phone (Wi-Fi)**   | `http://YOUR_MAC_LAN_IP:5001/api`      |

- `10.0.2.2` is a special alias the Android emulator uses to reach your Mac's `localhost`.
- A **real phone cannot** use `127.0.0.1`/`10.0.2.2` — find your Mac's LAN IP with `ipconfig getifaddr en0` (e.g. `192.168.1.20`) and put `http://192.168.1.20:5001/api`. The phone must be on the **same Wi-Fi** as your Mac.

> **Cleartext HTTP:** because the dev API is `http://` (not `https`), the app is pre-configured to allow local cleartext traffic — Android via `android:usesCleartextTraffic="true"` in `AndroidManifest.xml`. (On iOS you'd add an App Transport Security exception in `ios/Runner/Info.plist`.)

## How forgot/reset password works on mobile
1. On the **Forgot password** screen, enter your email → the backend sends a reset email via Brevo SMTP (or prints the link to the backend terminal if SMTP is off).
2. The emailed link points to the **web** reset page (`…/reset-password.html?token=THE_TOKEN`).
3. On mobile, tap **"I have a reset token"**, paste the `token` value from that link, set a new password → the app calls the same `POST /api/auth/reset-password` endpoint. (You can later wire deep links to auto-fill the token; the screen already accepts a `token` parameter.)

## iOS note (this machine)
This project was scaffolded with the **Android** platform because **Xcode isn't installed** here, so iOS files (`ios/`) were not generated. To enable iOS later:
```bash
# install Xcode from the App Store first, then:
cd mobile_app
flutter create --platforms=ios .     # generates the ios/ folder (won't touch your lib/ code)
```
Then add an ATS exception in `ios/Runner/Info.plist` for local `http` testing.

## Mobile project structure
```
mobile_app/lib/
├── main.dart
├── core/        api_config.dart  api_client.dart  secure_storage.dart  validators.dart  theme.dart
├── models/      user.dart  country.dart
├── screens/     splash_screen.dart  login_screen.dart  signup_screen.dart
│                forgot_password_screen.dart  reset_password_screen.dart
│                dashboard_screen.dart  profile_screen.dart  users_screen.dart
└── widgets/     custom_text_field.dart  primary_button.dart  password_rules.dart
```

---

Built as a complete reference implementation of a secure auth portal. Enjoy!

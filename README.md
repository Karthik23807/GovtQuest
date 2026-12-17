# GovtQuest – Government Exam Preparation Platform

**GovtQuest** is a web-based platform designed to help students and job aspirants prepare for government examinations through organized study resources, exam updates, and personalized learning features.

The platform aims to simplify government exam preparation by bringing essential information and learning resources together in one place.

## 🚀 Features

- **User Authentication** – Secure user registration and login.
- **Email OTP Verification** – Verify user email addresses through OTP authentication.
- **Password Management** – Secure password hashing and password reset functionality.
- **User Dashboard** – A personalized dashboard to access platform features.
- **Exam Notifications** – Stay informed about the latest government examination updates.
- **Eligibility Checker** – Help users understand examination eligibility criteria.
- **Study Materials** – Access organized study resources.
- **Saved Exams** – Keep track of important examinations.
- **User Profile** – Manage personal account information.

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- React Router
- Axios
- React Query
- React Hook Form
- Lucide React
- i18next

### Backend
- Node.js
- Express.js
- JavaScript
- Prisma ORM
- Socket.IO

### Database
- PostgreSQL
- Supabase

### Authentication & Security
- JSON Web Tokens (JWT)
- bcrypt
- OTP-based email verification
- Zod

### Email Services
- Nodemailer
- Zoho Mail SMTP

### Development Tools
- Visual Studio Code
- Git & GitHub
- Postman
- npm

## 📁 Project Structure

```text
GovtQuest/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── package.json
│   └── ...
│
├── Docs/
├── .gitignore
└── README.md
```

*Note: The structure above is illustrative. Actual folders may vary depending on the implementation.*

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git
- PostgreSQL / Supabase account

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd GovtQuest
```

### 2. Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Setup Backend

Open another terminal:

```bash
cd backend
npm install
npm run dev
```

### 4. Environment Variables

Configure the required environment variables in your backend `.env` file.

```env
DATABASE_URL=
DIRECT_URL=
JWT_SECRET=
EMAIL_USER=
EMAIL_PASS=
```

Add the appropriate frontend environment variables if required.

**Important:** Never commit `.env` files, database credentials, SMTP passwords, or JWT secrets to GitHub.

### 5. Database Setup

Configure your PostgreSQL database connection and run the required Prisma migrations.

```bash
npx prisma generate
npx prisma migrate dev
```

## 🔐 Security

GovtQuest follows security practices such as:

- Password hashing using bcrypt.
- JWT-based authentication.
- Hashed OTP verification.
- Protected API routes.
- Input validation using Zod.
- Environment-based configuration.

## 🎯 Project Objective

The primary objective of GovtQuest is to create a centralized and user-friendly platform that makes government examination preparation more accessible, organized, and convenient.

## 👨‍💻 Developer

**Karthik S**

BE Civil Engineering Student | Full Stack Web Developer

- Portfolio: https://karthikpro.vercel.app/
- GitHub: https://github.com/Karthik23807

---

<p align="center">
  <strong>GovtQuest</strong><br/>
  Your Preparation. Your Progress. Your Government Career.
</p>
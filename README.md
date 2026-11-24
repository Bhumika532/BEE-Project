# ContactFlow — Contact Manager & Mini CRM
> **Continuous Evaluation 1 (CE-1) Submission**  
> Covers 60% Web Development Syllabus: Units 1–4 (React 18, Node.js, Express, MongoDB Atlas, RESTful CRUD)

---

## 🌟 Project Overview
ContactFlow is a full-stack Contact Management and Mini CRM system developed for the CE-1 college evaluation. It provides real-time persistent contact storage in MongoDB, complete RESTful CRUD operations, category filtering, search, favorite toggling, and an intuitive, mobile-responsive UI styled with Tailwind CSS.

---

## 🛠️ Technology Stack & Syllabus Alignment

| Syllabus Unit | Technology | Role in Project |
|---|---|---|
| **Unit 1: Frontend Fundamentals** | React 18, Vite, Tailwind CSS | Modular components, hooks (`useState`, `useEffect`, `useCallback`), responsive UI |
| **Unit 1: Client-Side Routing & Forms** | React Router v6, React Hook Form | Dynamic routing (`/`, `/contacts/:id`), form validation & sanitization |
| **Unit 2: Node.js & Modules** | Node.js (v24), npm, ES Modules | Project structure, environment variables (`dotenv`), module system |
| **Unit 3: Express.js & REST APIs** | Express 4, CORS, Custom Middleware | RESTful routing, status codes (200, 201, 400, 404, 500), error handling |
| **Unit 4: Persistent Data Storage** | MongoDB Atlas / Local MongoDB, Mongoose | Schema design, field constraints, compound index, CRUD queries |
| **Integration** | Axios | Asynchronous HTTP requests, loading spinners, and error alerts |

---

## 🚀 How to Run the Project Locally

### 1. Prerequisites
- **Node.js** (v18 or higher recommended; v24 installed)
- **MongoDB** (Local MongoDB running on `mongodb://127.0.0.1:27017` OR MongoDB Atlas connection string)

### 2. Start the Backend Server (Express + MongoDB)
Open a terminal in the root folder:
```bash
cd server
npm install
npm run seed       # (Optional) Populates 6 realistic sample contacts for demonstration
npm run dev        # Starts server on http://localhost:5000 using nodemon
```
*Output in terminal:*
```
[Database] MongoDB Connected: 127.0.0.1/contact_manager_crm
🚀 Contact Manager Server running on port 5000
📡 Health Check: http://localhost:5000/api/health
👥 Contacts API: http://localhost:5000/api/contacts
```

### 3. Start the Frontend Client (React + Vite)
Open a **second terminal** in the root folder:
```bash
cd client
npm install
npm run dev        # Starts Vite dev server on http://localhost:5173
```
Open your browser and navigate to: **`http://localhost:5173`**

---

## ☁️ How to Switch to MongoDB Atlas

1. Open `server/.env`.
2. Replace `MONGODB_URI` with your Atlas connection string:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/contact_manager_crm?retryWrites=true&w=majority
   CLIENT_URL=http://localhost:5173
   ```
3. Ensure your MongoDB Atlas cluster has IP Whitelist set to `0.0.0.0/0` (Allow from anywhere) under **Network Access**.
4. Restart the server with `npm run dev` or run `npm run seed` to populate Atlas.

---

## 📡 REST API Documentation

| HTTP Method | Route | Description | Request Body / Query | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/health` | Server health check | None | 200 |
| `GET` | `/api/contacts` | List contacts with optional filters | `?search=term&category=Work&favorite=true` | 200, 500 |
| `GET` | `/api/contacts/:id` | Get single contact details | None | 200, 404 |
| `POST` | `/api/contacts` | Create a new contact | `{ firstName, email, phone, company, ... }` | 201, 400 |
| `PUT` | `/api/contacts/:id` | Update contact | `{ firstName, email, phone, ... }` | 200, 400, 404 |
| `DELETE` | `/api/contacts/:id` | Delete contact from MongoDB | None | 200, 404 |
| `PATCH` | `/api/contacts/:id/favorite` | Toggle favorite status | None | 200, 404 |

---

## 🎓 College Viva & Evaluation Prep (Q&A)

### Q1: What is the purpose of Mongoose in this project?
**Answer:** Mongoose is an Object Data Modeling (ODM) library for MongoDB and Node.js. It allows us to define rigid schemas with built-in validation (e.g., email regex format, min/max length, required fields) and provides simple asynchronous methods like `.find()`, `.create()`, `.findByIdAndUpdate()`, and `.findByIdAndDelete()`.

### Q2: How does the middleware pipeline work in Express?
**Answer:** In Express, middleware functions execute sequentially in the order defined:
1. `cors()` handles cross-origin browser requests.
2. `express.json()` parses raw JSON request bodies into `req.body`.
3. Custom request logger logs the HTTP method and timestamp.
4. Route-level validation (`validateContact`) validates and sanitizes input.
5. Error-handling middleware (`errorHandler`) catches and formats any uncaught exceptions into clean JSON error responses with appropriate HTTP status codes.

### Q3: Why is React Hook Form used instead of standard controlled inputs?
**Answer:** `react-hook-form` minimizes unnecessary component re-renders by utilizing uncontrolled inputs with ref registration, resulting in better performance and cleaner code for complex forms with validation rules.

### Q4: What features are planned for subsequent evaluations (CE-2 & Final)?
**Answer:** Features deferred to later evaluations include:
- CSV Bulk Import & Export (`Multer`, `csv-parse`, `json2csv`)
- User Authentication & Authorization using JWT and `bcrypt`
- Interaction history log and activity timeline
- Contact groups and tagging
- CRM analytics dashboard and pipeline charts

# MindTrack

A full-stack mental wellbeing web application.  
Features a Mood Tracking and Personalised Feedback Dashboard


---

## Project Structure

```
MindTrack/
├── backend/
│   ├── src/
│   │   ├── app.js              App setup
│   │   ├── server.js           Server entry
│   │   ├── database.js         SQLite schema and connection
│   │   ├── controllers/
│   │   │   ├── authController.js   Register / login logic
│   │   │   └── moodController.js   Mood + dashboard + insight
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   └── moods.js
│   │   └── middleware/
│   │       └── auth.js         
│   ├── tests/
│   │   └── moods.test.js       aut tests
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx             Routing and auth
    │   ├── index.css           styling
    │   ├── services/
    │   │   └── api.js          all API calls
    │   ├── components/
    │   │   └── NavBar.jsx
    │   └── pages/
    │       ├── Login.jsx
    │       ├── Register.jsx
    │       ├── MoodEntry.jsx   mood logging form
    │       ├── Dashboard.jsx   stats + chart + insight
    │       └── MoodHistory.jsx table + edit/delete
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Running the Project Locally

### Prerequisites

- Node.js v18 or later — https://nodejs.org
- npm (comes with node)
-
### 1. Install dependencies

Open two terminals, one in `backend/` and one in `frontend/`.

```bash
cd backend
npm install
```

```bash
cd frontend
npm install
```

### 2. Configure the backend

```bash
cp .env.example .env
```

Open `backend/.env` and set a `JWT_SECRET`:

```
PORT=5000
JWT_SECRET=replace
NODE_ENV=development
```

### 3. Start the servers

```bash
cd backend
npm run dev
```

```bash
cd frontend
npm run dev
```

Open http://localhost:5173 in your browser.

---

Note: No verification required for creating an account. Make an account and it is stored in the file database.

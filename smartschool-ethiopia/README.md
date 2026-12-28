# SmartSchool Ethiopia — Homework & Assignment Management

Full-stack web application built with **React (HTML/JSX + CSS)** on the frontend and **Laravel REST API** on the backend.

## Project Structure
```text
smartschool-ethiopia/
├── backend/   # Laravel API (migration, model, controller, routes)
└── frontend/  # React component & stylesheet
```

## Quick Setup

### 1. Backend (Laravel)
1. Copy the files inside `backend/` into your Laravel project matching their relative paths.
2. Run the database migration:
   ```bash
   php artisan migrate
   ```
3. Configure `config/cors.php` so your React dev server can call `/api/v1/assignments`.

### 2. Frontend (React)
1. Copy the files inside `frontend/` into your React project's `src/` folder.
2. Import and render `HomeworkManager` inside `src/App.jsx`:
   ```jsx
   import HomeworkManager from "./components/HomeworkManager";

   export default function App() {
     return <HomeworkManager />;
   }
   ```
3. Start the development server (`npm run dev` or `npm start`).

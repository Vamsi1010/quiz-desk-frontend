# Quiz Desk • React frontend

Timed quizzes, saved answers, result history, rankings and the administrator quiz builder. Pair with quiz-desk-backend.

Use Node 20+. Run `npm ci`, `npm run build`, then `python -m http.server 5173 --bind 127.0.0.1 --directory dist`. Open http://127.0.0.1:5173 with the API running on port 8080.

On Vercel, import this repository and set API_ORIGIN to the public HTTPS Render origin without /api. Rebuild after changing it. All frontend configuration is public. Keep database credentials and signing keys on Render.

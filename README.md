# ResearchHub

ResearchHub manages university research from proposal submission to project delivery. Researchers submit a written proposal or PDF. A supervisor endorses it or returns it for revision. An administrator then assigns reviewers and records a decision after all reviews are submitted. Approval creates a project for tracking team members, tasks, grants, expenses, and document versions.

The app also includes publication records, topic and venue suggestions, role-based dashboards, notifications, and audit logs. It uses React, Vite, NestJS, and PostgreSQL.

## Run locally

1. Install Node.js 22.12 or later and PostgreSQL. Create a database named `researchhub`.
2. In the project root, run `npm ci`.
3. Create `backend/.env` with the following settings. Replace the database credentials and JWT secrets with your local values. The two secrets must be different and at least 32 characters each.

   ```dotenv
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/researchhub
   FRONTEND_ORIGIN=http://localhost:5173
   JWT_ACCESS_SECRET=YOUR_ACCESS_SECRET
   JWT_REFRESH_SECRET=YOUR_REFRESH_SECRET
   SEED_PASSWORD=ResearchHub26!
   ```

4. From the project root, run:

   ```bash
   npm run migration:run
   npm run seed
   npm run dev:backend
   ```

5. In a second terminal, run `npm run dev:frontend` and open [ResearchHub](http://localhost:5173).

Sign in as `researcher@researchhub.edu`, `supervisor@researchhub.edu`, `reviewer@researchhub.edu`, or `admin@researchhub.edu` using the password you set in `SEED_PASSWORD`. The [API docs](http://localhost:3000/api/docs) are available while the backend is running.

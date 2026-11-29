# Trajectory frontend

The React app for [Trajectory](../README.md): React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios and React Hook Form.

## Run it

With the backend running on port 8080:

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

| Command | What it does |
|---|---|
| `npm run dev` | Development server with instant reload |
| `npm run build` | Type-checks and builds the production files into `dist/` |
| `npm run lint` | Checks the code with oxlint |

## Configuration

`VITE_API_BASE_URL` sets the API address. It is `http://localhost:8080/api` in `.env.development`, and `/api` in the Docker image, where Nginx forwards it to the backend.

## Structure

```
src/
  api/          Axios client and one file per API area
  auth/         Login state (AuthContext) and protected routes
  theme/        Light / Dark / System theme
  components/   Shared pieces: layout, fields, dialogs, badges
  pages/        One file per page
  types/        TypeScript shapes matching the API
  utils/        Labels and date formatting
```
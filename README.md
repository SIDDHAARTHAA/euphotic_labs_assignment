# euphotic_labs_assignment

Full stack assignment submission with:

- SQLite-backed dish storage seeded from `dish-assignment.json`
- Express APIs to list dishes and toggle `isPublished`
- React dashboard to view dishes and update publish status
- Server-Sent Events for real-time backend-driven updates

## Run

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

## API

- `GET /api/dishes`
- `POST /api/dishes/:dishId/toggle`
- `GET /api/dishes/stream`

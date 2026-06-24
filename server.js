import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const port = process.env.PORT || 3001;
const dbDir = path.join(__dirname, "data");
const dbPath = path.join(dbDir, "dishes.db");
const schemaPath = path.join(__dirname, "schema.sql");
const seedPath = path.join(__dirname, "dish-assignment.json");
const frontendDistPath = path.join(__dirname, "frontend", "dist");

fs.mkdirSync(dbDir, { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec(fs.readFileSync(schemaPath, "utf8"));

const seedData = JSON.parse(fs.readFileSync(seedPath, "utf8"));
const dishCount = db.prepare("SELECT COUNT(*) AS count FROM dishes").get().count;

if (dishCount === 0) {
  const insertDish = db.prepare(`
    INSERT INTO dishes (dishId, dishName, imageUrl, isPublished)
    VALUES (@dishId, @dishName, @imageUrl, @isPublished)
  `);

  for (const dish of seedData) {
    insertDish.run({
      ...dish,
      isPublished: dish.isPublished ? 1 : 0,
    });
  }
}

const mapDish = (dish) => ({
  ...dish,
  isPublished: Boolean(dish.isPublished),
});

const getDishes = () =>
  db
    .prepare(
      "SELECT dishId, dishName, imageUrl, isPublished FROM dishes ORDER BY CAST(dishId AS INTEGER)"
    )
    .all()
    .map(mapDish);

const clients = new Set();

const sendEvent = (res, event, data) => {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
};

const broadcastDishes = () => {
  const dishes = getDishes();

  for (const client of clients) {
    sendEvent(client, "dishes-updated", dishes);
  }
};

let lastSnapshot = JSON.stringify(getDishes());

setInterval(() => {
  const nextSnapshot = JSON.stringify(getDishes());

  if (nextSnapshot !== lastSnapshot) {
    lastSnapshot = nextSnapshot;
    broadcastDishes();
  }
}, 2000);

app.use(cors());
app.use(express.json());

app.get("/api/dishes", (_req, res) => {
  res.json(getDishes());
});

app.post("/api/dishes/:dishId/toggle", (req, res) => {
  const { dishId } = req.params;
  const dish = db
    .prepare("SELECT dishId, isPublished FROM dishes WHERE dishId = ?")
    .get(dishId);

  if (!dish) {
    res.status(404).json({ message: "Dish not found" });
    return;
  }

  const nextValue = dish.isPublished ? 0 : 1;

  db.prepare("UPDATE dishes SET isPublished = ? WHERE dishId = ?").run(
    nextValue,
    dishId
  );

  lastSnapshot = JSON.stringify(getDishes());
  broadcastDishes();

  const updatedDish = db
    .prepare(
      "SELECT dishId, dishName, imageUrl, isPublished FROM dishes WHERE dishId = ?"
    )
    .get(dishId);

  res.json(mapDish(updatedDish));
});

app.get("/api/dishes/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  clients.add(res);
  sendEvent(res, "dishes-updated", getDishes());

  req.on("close", () => {
    clients.delete(res);
  });
});

if (fs.existsSync(path.join(frontendDistPath, "index.html"))) {
  app.use(express.static(frontendDistPath));

  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

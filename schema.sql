CREATE TABLE IF NOT EXISTS dishes (
  dishId TEXT PRIMARY KEY,
  dishName TEXT NOT NULL,
  imageUrl TEXT NOT NULL,
  isPublished INTEGER NOT NULL CHECK (isPublished IN (0, 1))
);

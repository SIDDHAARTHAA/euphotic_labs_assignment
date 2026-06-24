import { useEffect, useState } from "react";

const apiBaseUrl = "http://localhost:3001";

function App() {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState("");

  useEffect(() => {
    const loadDishes = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/dishes`);

        if (!response.ok) {
          throw new Error("Failed to load dishes");
        }

        const data = await response.json();
        setDishes(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadDishes();
  }, []);

  useEffect(() => {
    const eventSource = new EventSource(`${apiBaseUrl}/api/dishes/stream`);

    eventSource.addEventListener("dishes-updated", (event) => {
      setDishes(JSON.parse(event.data));
      setError("");
      setLoading(false);
    });

    eventSource.onerror = () => {
      setError("Realtime connection lost");
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const toggleDish = async (dishId) => {
    try {
      setTogglingId(dishId);
      setError("");

      const response = await fetch(`${apiBaseUrl}/api/dishes/${dishId}/toggle`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to update dish");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setTogglingId("");
    }
  };

  return (
    <main className="page">
      <section className="header">
        <h1>Dish Dashboard</h1>
        <p>Manage the published status of each dish.</p>
      </section>

      {loading && <p className="status-message">Loading dishes...</p>}
      {error && <p className="status-message error">{error}</p>}

      <section className="grid">
        {dishes.map((dish) => (
          <article className="card" key={dish.dishId}>
            <img className="dish-image" src={dish.imageUrl} alt={dish.dishName} />
            <div className="card-content">
              <div>
                <h2>{dish.dishName}</h2>
                <p>Dish ID: {dish.dishId}</p>
                <span className={dish.isPublished ? "badge published" : "badge unpublished"}>
                  {dish.isPublished ? "Published" : "Unpublished"}
                </span>
              </div>

              <button
                className="toggle-button"
                onClick={() => toggleDish(dish.dishId)}
                disabled={togglingId === dish.dishId}
              >
                {togglingId === dish.dishId ? "Updating..." : "Toggle Status"}
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

export default App;

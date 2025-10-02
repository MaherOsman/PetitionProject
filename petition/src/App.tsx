import { useState } from "react";
import maher from "./assets/mahissimo.jpg";
import "./App.css";

function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <div className="img-wrap">
        <img src={maher} className="legend" alt="Maher" />
      </div>

      <h1>Rest In Peace</h1>

      <div className="card">
        <button onClick={() => setCount((n) => n + 1)}>
          Respects paid: {count}
        </button>
      </div>
    </>
  );
}

export default App;

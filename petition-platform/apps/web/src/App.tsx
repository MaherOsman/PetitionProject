import { useState } from 'react';

function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>Petition Platform - Web App</h1>
      <p>Vite + React + TypeScript</p>
      <button onClick={() => setCount((count) => count + 1)}>
        count is {count}
      </button>
      <p style={{ marginTop: '2rem', color: '#666' }}>
        Frontend is running! Start building your petition platform.
      </p>
    </div>
  );
}

export default App;

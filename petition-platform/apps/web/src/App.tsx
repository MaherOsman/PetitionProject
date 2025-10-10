import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';

function App() {
  return (
    <Router>
      <Toaster position="top-right" richColors />
      <Routes>
        <Route path="/onboarding" element={<OnboardingFlow />} />
        <Route path="/petitions" element={<div className="p-8">Petitions Page (Coming Soon)</div>} />
        <Route path="/petitions/near-me" element={<div className="p-8">Near Me (Coming Soon)</div>} />
        <Route path="/" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

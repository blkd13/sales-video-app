import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { SessionProvider } from './context/SessionContext';
import { Dashboard } from './pages/Dashboard';
import { Call } from './pages/Call';
import './styles/index.css';

function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/call/:sessionId" element={<Call />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  );
}

export default App;

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CallProvider } from './context/CallContext';
import { Join } from './pages/Join';
import { Call } from './pages/Call';
import './styles/index.css';

function App() {
  return (
    <BrowserRouter>
      <CallProvider>
        <Routes>
          <Route path="/" element={<Join />} />
          <Route path="/join/:code" element={<Join />} />
          <Route path="/call" element={<Call />} />
        </Routes>
      </CallProvider>
    </BrowserRouter>
  );
}

export default App;

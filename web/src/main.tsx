import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { Guest } from './pages/Guest';
import { Host } from './pages/Host';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Guest />} />
        <Route path="/host" element={<Host />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

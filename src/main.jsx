import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Welcome from './Welcome.jsx';
import InstallPrompt from './InstallPrompt.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Welcome />
    <InstallPrompt />
  </StrictMode>,
);

import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/index.css';
import App from './App.jsx';

const root = document.getElementById('root');
const app = (
  <StrictMode>
    {/* page changes are urgent: the doorway animation waits for them */}
    <BrowserRouter useTransitions={false}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Production pages arrive prerendered; the dev server sends an empty shell.
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);

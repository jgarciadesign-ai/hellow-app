import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const root = createRoot(document.getElementById('root'));
if (['/auth', '/auth/'].includes(window.location.pathname)) {
  import('./AuthPreview.jsx').then(({ default: AuthPreview }) => root.render(<AuthPreview />));
} else {
  root.render(<App />);
}

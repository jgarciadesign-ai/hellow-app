import React from 'react';
import { createRoot } from 'react-dom/client';
import AuthPreview from './AuthPreview.jsx';
import './index.css';

if (navigator.standalone || window.matchMedia('(display-mode: standalone)').matches) {
  document.documentElement.dataset.hellowStandalone = '';
}

createRoot(document.getElementById('root')).render(<AuthPreview />);

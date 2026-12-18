import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/bricolage-grotesque';
import '../index.css';
import App from './Landing.jsx';

createRoot(document.getElementById('root')).render(<App />);

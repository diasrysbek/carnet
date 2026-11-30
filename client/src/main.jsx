import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/literata';
import '@fontsource-variable/golos-text';
import './i18n/index.js';
import './styles/tokens.css';
import './styles/base.css';
import App from './app/App.jsx';

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);

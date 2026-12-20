import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { CreditProvider } from './contexts/CreditContext';
import { HelmetProvider } from 'react-helmet-async';
import './i18n/i18n';
import { captureFirstTouch } from './utils/attribution';

// Remember where this visitor first came from (stored on the account at sign-up).
captureFirstTouch();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  // <React.StrictMode>
    <div>
      <HelmetProvider>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true
        }}
      >
        <LanguageProvider>
          <AuthProvider>
            <CreditProvider>
              <App />
            </CreditProvider>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
      </HelmetProvider>
    </div>
  // </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

import React from 'react';
import ReactDOM from 'react-dom/client';
import { Providers } from '@/app/providers';
import App from '@/App';
import '@/index.css';

const root = document.getElementById('root');
if (root === null) {
  throw new Error('Missing #root element in index.html');
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Providers>
      <App />
    </Providers>
  </React.StrictMode>,
);

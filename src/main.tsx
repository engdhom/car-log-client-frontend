import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import './styles/global.css';
import { makeStore } from './app/store';
import { App } from './App';

// Composition root: concrete services are created here only.
const store = makeStore({});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);

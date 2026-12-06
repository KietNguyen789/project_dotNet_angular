import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Provider } from "react-redux";
import { objStore } from "~/Gadgets/Aecg_Store";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={objStore}>
      <App />
    </Provider>
  </StrictMode>,
)

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import "./App.css";
import App from "./App.jsx";
import { APIProvider } from "@vis.gl/react-google-maps";
import { store } from "./app/store.js";
import { ToastProvider } from "./Toast/ToastProvider";
import 'react-big-calendar/lib/css/react-big-calendar.css';

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
      <APIProvider apiKey="AIzaSyBJwdxXuIjJg_JQKhigGbO0OZ1IullBNCM">
      <ToastProvider>
      <App />
      </ToastProvider>
      
      </APIProvider>
       
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
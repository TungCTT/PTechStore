import React from "react";
import { BrowserRouter } from "react-router-dom";
import AuthBootstrap from "./components/AuthBootstrap/AuthBootstrap";
import AppRoutes from "./routes/AppRoutes";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <AuthBootstrap>
        <AppRoutes />
      </AuthBootstrap>
    </BrowserRouter>
  );
}

export default App;

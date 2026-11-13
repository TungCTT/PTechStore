import AppRoutes from "./routes/AppRoutes";
import ReduxProvider from "./redux/provider";
import AuthBootstrap from "./components/AuthBootstrap/AuthBootstrap";
import Toast from "./components/common/Toast/Toast";
import "./App.css";

function App() {
  return (
    <ReduxProvider>
      <AuthBootstrap />
      <AppRoutes />
      <Toast />
    </ReduxProvider>
  );
}

export default App;

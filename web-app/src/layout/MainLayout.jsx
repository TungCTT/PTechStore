import { Outlet } from "react-router-dom";
import ChatbotWidget from "../components/common/ChatbotWidget/ChatbotWidget";
import Footer from "./footer/Footer";
import Header from "./header/Header";
import "./MainLayout.css";

export default function MainLayout() {
  return (
    <div className="main-layout">
      <Header />
      <main className="main-layout__content">
        <Outlet />
      </main>
      <Footer />
      <ChatbotWidget />
    </div>
  );
}

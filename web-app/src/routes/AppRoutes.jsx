import { useEffect } from "react";
import { BrowserRouter as Router, Route, Routes, useLocation } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute/ProtectedRoute";
import AuthLayout from "../layout/AuthLayout/AuthLayout";
import MainLayout from "../layout/MainLayout";
import Login from "../pages/Login/Login";
import Register from "../pages/Register/Register";
import ForgotPassword from "../pages/ForgotPassword/ForgotPassword";
import Authenticate from "../pages/Authenticate/Authenticate";
import Home from "../pages/Home/Home";
import Account from "../pages/Account/Account";
import ProductDetail from "../pages/ProductDetail/ProductDetail";
import Category from "../pages/Category/Category";
import CategoryBrand from "../pages/CategoryBrand/CategoryBrand";
import Cart from "../pages/Cart/Cart";
import Checkout from "../pages/Checkout/Checkout";
import OrderResult from "../pages/OrderResult/OrderResult";
import BuildPc from "../pages/BuildPc/BuildPc";
import Search from "../pages/Search/Search";
import NotFound from "../pages/NotFound/NotFound";

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}

const AppRoutes = () => {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        <Route path="/authenticate" element={<Authenticate />} />

        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/category" element={<Category />} />
          <Route path="/category/:categorySlug" element={<Category />} />
          <Route path="/category/:categorySlug/:brandSlug" element={<CategoryBrand />} />
          <Route path="/product-detail" element={<ProductDetail />} />
          <Route path="/products/:productId" element={<ProductDetail />} />
          <Route path="/build-pc" element={<BuildPc />} />
          <Route path="/cart" element={<Cart />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/thank-you" element={<OrderResult />} />
            <Route path="/order-result" element={<OrderResult />} />
            <Route path="/account" element={<Account />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
};

export default AppRoutes;

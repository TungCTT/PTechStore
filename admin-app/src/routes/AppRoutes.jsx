import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute/ProtectedRoute";
import AdminLayout from "../layout/AdminLayout";
import Login from "../pages/Login/Login";
import Dashboard from "../pages/Dashboard/Dashboard";
import Products from "../pages/Products/Products";
import CategoriesBrands from "../pages/CategoriesBrands/CategoriesBrands";
import StockEntry from "../pages/StockEntry/StockEntry";
import Orders from "../pages/Orders/Orders";
import RefundRequests from "../pages/RefundRequests/RefundRequests";
import VectorManagement from "../pages/VectorManagement/VectorManagement";
import ReviewsComments from "../pages/ReviewsComments/ReviewsComments";
import UsersRoles from "../pages/UsersRoles/UsersRoles";

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="categories-brands" element={<CategoriesBrands />} />
        <Route path="stock-entries" element={<StockEntry />} />
        <Route path="orders" element={<Orders />} />
        <Route path="refund-requests" element={<RefundRequests />} />
        <Route path="vector-sync" element={<VectorManagement />} />
        <Route path="reviews-comments" element={<ReviewsComments />} />
        <Route path="users-roles" element={<UsersRoles />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;

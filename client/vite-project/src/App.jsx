import PageMetadata from './components/PageMetadata';
import InformationPage from './pages/InformationPage';
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Shop from './components/Shop';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import UserDashboard from './pages/UserDashboard';
import WomenDashboard from './pages/WomenDashboard';
import Products from './pages/Products';
import ProductDetails from './pages/ProductDetails';
import Services from './pages/Services';
import Help from './pages/Help';
import About from './pages/About';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import SetupPreferences from './pages/SetupPreferences';
import StoreMotion from './components/StoreMotion';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <StoreMotion />
      <PageMetadata />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/wishlist" element={<Shop key="wishlist" accountPage="wishlist" />} />
        <Route path="/cart" element={<Shop key="cart" accountPage="cart" />} />
        <Route path="/addresses" element={<Shop key="addresses" accountPage="addresses" storefront />} />
        <Route path="/orders" element={<Shop key="orders" accountPage="orders" storefront />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/setup-preferences" element={<SetupPreferences />} />
        <Route path="/chat" element={<Navigate to="/" replace />} />
        <Route path="/user-dashboard" element={<UserDashboard />} />
        <Route path="/women-dashboard" element={<WomenDashboard />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/services" element={<Services />} />
        <Route path="/help" element={<Help />} />
        <Route path="/about" element={<About />} />
        <Route path="/booking" element={<Navigate to="/" replace />} />
        <Route path="/clinic" element={<Navigate to="/" replace />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/reset-password/:token" element={<Navigate to="/forgot-password" replace />} />
        <Route path="/privacy" element={<InformationPage privacy />} />
        <Route path="*" element={<InformationPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

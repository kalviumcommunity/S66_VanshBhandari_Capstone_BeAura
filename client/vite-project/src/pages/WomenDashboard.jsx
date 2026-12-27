import useProfile from '../useProfile';
import AskBeAura from '../components/AskBeAura';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ProfileModal from '../components/ProfileModal';

export default function WomenDashboard() {
  const { user, failed } = useProfile();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const navigate = useNavigate();

  if (failed) return <p role="alert">Unable to load profile. <button onClick={() => window.location.reload()}>Retry</button></p>;

  if (!user) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="bg-surface text-on-surface min-h-screen">
      
      <nav className="fixed top-0 w-full z-50 bg-[#faf9f6]/70 dark:bg-[#1a1c1a]/70 backdrop-blur-xl border-b border-rose-100">
        <div className="flex justify-between items-center px-8 py-4 max-w-7xl mx-auto">
          <Link to="/" className="font-headline text-2xl font-bold text-rose-800 tracking-tighter">BeAura Woman</Link>
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/user-dashboard" className="font-headline text-lg tracking-tight text-[#45483c] hover:text-rose-800 transition-colors">Men's Dashboard</Link>
            <Link to="/women-dashboard" className="font-headline text-lg tracking-tight text-rose-800 font-semibold border-b-2 border-rose-800 pb-1">Women's Hub</Link>
            <Link to="/products?audience=women" className="font-headline text-lg tracking-tight text-[#45483c] hover:text-rose-800 transition-colors">Shop</Link>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('user'); navigate('/'); }} className="text-secondary text-sm font-semibold hover:underline">Logout</button>
            <div onClick={() => setShowProfileModal(true)} className="h-10 w-10 rounded-full bg-surface-container-highest flex items-center justify-center border border-outline-variant/20 overflow-hidden cursor-pointer hover:scale-105 hover:border-primary transition-all">
              <span className="material-symbols-outlined text-2xl text-rose-800">person</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-16 px-6 max-w-7xl mx-auto space-y-16">
        <header className="space-y-2">
          <span className="font-label text-[0.6875rem] uppercase tracking-[0.15em] text-rose-600 font-medium">Hello there, {user.name}</span>
          <h1 className="font-headline text-4xl md:text-5xl text-on-surface tracking-tight font-bold">Your Essence Dashboard</h1>
          <p className="text-on-surface-variant max-w-xl text-lg">Explore skincare and haircare, or ask BeAura for suggestions that fit your preferences.</p>
          <AskBeAura audience="women" />
          <Link className="inline-block md:hidden py-2 text-rose-700 underline" to="/user-dashboard">Men’s Dashboard</Link>
        </header>

        <div className="flex gap-4">
            <button onClick={() => navigate('/products?audience=women')} className="px-6 py-3 bg-white text-rose-700 border border-rose-200 rounded-xl shadow hover:bg-rose-50 transition-all font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined">shopping_bag</span> Browse products
            </button>
        </div>
      </main>

      <ProfileModal isOpen={showProfileModal} onClose={() => setShowProfileModal(false)} user={user} />
    </div>
  );
}

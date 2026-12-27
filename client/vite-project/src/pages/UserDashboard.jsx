import useProfile from '../useProfile';
import AskBeAura from '../components/AskBeAura';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function UserDashboard() {
  const { user, failed } = useProfile();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const navigate = useNavigate();

  if (failed) return <p role="alert">Unable to load profile. <button onClick={() => window.location.reload()}>Retry</button></p>;

  if (!user) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="bg-surface text-on-surface min-h-screen">
      
      <nav className="fixed top-0 w-full z-50 bg-[#faf9f6]/70 dark:bg-[#1a1c1a]/70 backdrop-blur-xl">
        <div className="flex justify-between items-center px-8 py-4 max-w-7xl mx-auto">
          <Link to="/" className="font-headline text-2xl font-bold text-[#3e5219] dark:text-[#c2ceaa] tracking-tighter">BeAura</Link>
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/user-dashboard" className="font-headline text-lg tracking-tight text-[#3e5219] dark:text-[#c2ceaa] font-semibold border-b-2 border-[#3e5219] pb-1">Men's Dashboard</Link>
            <Link to="/women-dashboard" className="font-headline text-lg tracking-tight text-[#45483c] hover:text-[#3e5219] transition-colors">Women's Hub</Link>
            <Link to="/products?audience=men" className="font-headline text-lg tracking-tight text-[#45483c] hover:text-[#3e5219] transition-colors">Shop</Link>
          </div>
          <div className="flex items-center gap-4">
            <button className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-all">notifications</button>
            <button onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('user'); navigate('/'); }} className="text-secondary text-sm font-semibold hover:underline">Logout</button>
            <div onClick={() => setShowProfileModal(true)} className="h-10 w-10 rounded-full bg-surface-container-highest flex items-center justify-center border border-outline-variant/20 overflow-hidden cursor-pointer hover:scale-105 hover:border-primary transition-all">
              <span className="material-symbols-outlined text-2xl">person</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-16 px-6 max-w-7xl mx-auto space-y-16">
        
        <header className="space-y-2">
          <span className="font-label text-[0.6875rem] uppercase tracking-[0.15em] text-on-surface-variant font-medium">Welcome back, {user.name}</span>
          <h1 className="font-headline text-4xl md:text-5xl text-on-surface tracking-tight font-bold">Your Radiance Dashboard</h1>
          <p className="text-on-surface-variant max-w-xl text-lg">Explore skincare and haircare, or ask BeAura for suggestions that fit your preferences.</p>
          <AskBeAura audience="men" />
          <Link className="inline-block md:hidden py-2 text-primary underline" to="/women-dashboard">Women’s Hub</Link>
        </header>

        
        <div className="flex gap-4">
            <button onClick={() => navigate('/products?audience=men')} className="px-6 py-3 bg-surface-container-lowest text-primary border border-primary/20 rounded-xl shadow hover:bg-primary hover:text-white transition-all font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined">shopping_bag</span> Browse products
            </button>
        </div>

        
      </main>

      
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-[2rem] p-8 max-w-md w-full mx-4 shadow-2xl relative text-on-surface">
            <button 
              onClick={() => setShowProfileModal(false)} 
              className="absolute top-6 right-6 text-on-surface-variant hover:text-primary transition-colors focus:outline-none"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>
            <div className="flex flex-col items-center mb-6">
              <div className="h-20 w-20 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-5xl">person</span>
              </div>
              <h2 className="font-headline text-3xl font-bold text-primary">{user.name}</h2>
              <p className="text-sm text-on-surface-variant mt-1">{user.email}</p>
            </div>
            <div className="space-y-4 pt-4 border-t border-outline-variant/10">
              <div className="flex justify-between items-center bg-surface-container-low/50 px-4 py-3 rounded-xl">
                <span className="text-xs uppercase tracking-wider text-on-surface-variant font-medium">Skin Type</span>
                <span className="text-sm font-semibold text-primary capitalize">{user.skinType || "Not Analyzed"}</span>
              </div>
              <div className="flex justify-between items-center bg-surface-container-low/50 px-4 py-3 rounded-xl">
                <span className="text-xs uppercase tracking-wider text-on-surface-variant font-medium">Hair Type</span>
                <span className="text-sm font-semibold text-primary capitalize">{user.hairType || "Not Analyzed"}</span>
              </div>
              <div className="flex justify-between items-center bg-surface-container-low/50 px-4 py-3 rounded-xl">
                <span className="text-xs uppercase tracking-wider text-on-surface-variant font-medium">Face Shape</span>
                <span className="text-sm font-semibold text-primary capitalize">{user.faceType || "Not Analyzed"}</span>
              </div>
            </div>
            <div className="mt-8 flex gap-4">
              <button 
                onClick={() => { setShowProfileModal(false); navigate('/products?audience=men'); }}
                className="flex-1 py-3 border border-outline-variant text-primary rounded-full text-xs uppercase tracking-widest font-semibold hover:bg-surface-container-low transition-all text-center"
              >
                Shop Routine
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

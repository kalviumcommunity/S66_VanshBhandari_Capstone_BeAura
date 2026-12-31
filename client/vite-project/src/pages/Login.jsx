import BrandLink from '../components/BrandLink';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { afterSignIn, askSearch } from '../preferenceRoutes';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { search } = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate(...afterSignIn(data.user, search));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="be-auth-page text-on-surface min-h-screen flex flex-col">
      
      <nav className="be-auth-header w-full z-50 flex justify-between items-center px-8 py-4 max-w-full">
        <BrandLink />
      </nav>

      
      <main className="flex-grow flex items-center justify-center px-4 py-8 sm:px-6 md:py-32">
        <div className="relative w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 overflow-hidden bg-surface-container-lowest rounded-xl border border-outline-variant/20 shadow-sm">
          
          
          <div className="relative h-52 sm:h-64 md:h-full md:min-h-[600px] bg-surface-container-low overflow-hidden">
            <div className="absolute inset-0 opacity-40 mix-blend-multiply bg-gradient-to-tr from-primary/20 to-transparent"></div>
            <img alt="Minimalist botanical skincare bottles on a textured surface" className="absolute inset-0 w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBw0RUbHJG4UzfvYA7XwhM2iHUglS8NuuAMU5JQbyTkkb483Y3L1bbEOv1GIUe4AweBWQbILcNyyADbExZvFIxMolVCShhcONZNJ0whPME99KFjJ-slVWLgma8qiSstNDYcyRIooNnuWAOORJdBEqwkHrusoDhJASDN6oElHlGelZSo99AjRwoeiAOzNMfp0Yct_ict46aD-KEOpkflFYtrGfbdD3Gma-1iB6CD9QqN23XRAe0IdcHS6Lway1qmB7B4_dv5XY42evtv" />
            <div className="absolute inset-0 p-5 md:p-12 flex flex-col justify-end text-white bg-gradient-to-t from-black/40 to-transparent">
              <h2 className="font-headline text-xl md:text-3xl italic mb-2 md:mb-4 leading-tight">Find products for your everyday care routine.</h2>
              <p className="font-body text-sm tracking-wide opacity-90 uppercase">Welcome to the Atelier</p>
            </div>
          </div>

          
          <div className="min-w-0 p-5 sm:p-8 md:p-16 flex flex-col justify-center">
            <div className="max-w-md mx-auto w-full">
              <header className="mb-10">
                <p className="text-xs text-on-surface-variant font-medium mb-2">Member access</p>
                <h1 className="font-headline text-4xl text-on-surface tracking-tight leading-none mb-3 font-normal">Sign in</h1>
                <p className="text-on-surface-variant font-body text-sm leading-relaxed">Sign in to access your collection, orders, and Ask BeAura.</p>
              </header>

              {error && <p className="text-error text-sm mb-4">{error}</p>}

              <form onSubmit={handleLogin} className="space-y-6">
                <div className="group">
                  <label className="block text-xs font-medium text-on-surface-variant mb-2" htmlFor="email">Email address</label>
                  <input 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-surface-container-high border border-outline-variant/20 rounded-lg py-3.5 px-4 focus:ring-1 focus:ring-primary/30 focus:bg-surface-container-highest transition-colors placeholder:text-outline-variant/60"
                    id="email" 
                    placeholder="name@example.com"
                    type="email" 
                    required 
                  />
                </div>

                <div className="group">
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-medium text-on-surface-variant" htmlFor="password">Password</label>
                    <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
                  </div>
                  <div className="relative">
                    <input 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-surface-container-high border border-outline-variant/20 rounded-lg py-3.5 pl-4 pr-12 focus:ring-1 focus:ring-primary/30 focus:bg-surface-container-highest transition-colors placeholder:text-outline-variant/60"
                      id="password" 
                      placeholder="••••••••" 
                      type={showPassword ? "text" : "password"} 
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-outline-variant hover:text-primary transition-colors focus:outline-none flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? "visibility" : "visibility_off"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button className="w-full bg-primary text-on-primary py-3.5 rounded-full font-body font-medium text-sm hover:bg-primary-container hover:text-on-primary-container transition-colors" type="submit">
                    Sign in
                  </button>
                </div>
              </form>

              <GoogleSignInButton onError={setError} text="signin_with" />

              <div className="mt-12 pt-8 border-t border-outline-variant/20 text-center">
                <p className="text-on-surface-variant text-xs font-body tracking-tight">
                  New to BeAura? 
                  <Link to={'/signup' + (search === askSearch || search === '?intent=checkout' || search === '?intent=help' ? search : '')} className="text-primary font-bold ml-1 hover:underline decoration-primary/30 underline-offset-4">Create an account</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

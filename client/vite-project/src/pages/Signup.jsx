import BrandLink from '../components/BrandLink';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { afterSignIn, askSearch } from '../preferenceRoutes';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { search } = useLocation();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    try {
      const res = await fetch(`${API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Signup failed');
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate(...afterSignIn(data.user, search));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="be-auth-page text-on-surface min-h-screen flex flex-col">
      
      <nav className="be-auth-header w-full z-50 flex justify-between items-center px-8 py-6 max-w-none">
        <BrandLink />
      </nav>

      
      <main className="flex-grow flex items-center justify-center px-6 pt-32 pb-20">
        <div className="w-full max-w-md">
          
          <div className="bg-surface-container-lowest rounded-xl p-8 md:p-12 shadow-sm border border-outline-variant/20">
            <header className="text-center mb-8">
              <h1 className="font-headline text-3xl font-normal text-on-surface tracking-tight mb-2">Create your account</h1>
              <p className="text-on-surface-variant text-sm leading-relaxed">Explore the catalogue, save your routine, and ask BeAura.</p>
            </header>

            {error && <p className="text-error text-sm mb-4 text-center">{error}</p>}

            
            <form onSubmit={handleSignup} className="space-y-6">
              <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-on-surface-variant" htmlFor="full-name">Full name</label>
                  <input 
                    value={name} onChange={(e) => setName(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant/20 rounded-lg px-4 py-3 text-on-surface placeholder:text-outline-variant focus:ring-1 focus:ring-primary/30 transition-colors text-sm"
                    id="full-name" placeholder="Your name" type="text" required
                  />
              </div>
              <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-on-surface-variant" htmlFor="email">Email address</label>
                  <input 
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant/20 rounded-lg px-4 py-3 text-on-surface placeholder:text-outline-variant focus:ring-1 focus:ring-primary/30 transition-colors text-sm"
                    id="email" placeholder="name@example.com" type="email" required
                  />
              </div>
              <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                      <label className="block text-xs font-medium text-on-surface-variant" htmlFor="password">Password</label>
                  </div>
                  <div className="relative">
                    <input 
                      value={password} onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-surface-container-low border border-outline-variant/20 rounded-lg pl-4 pr-12 py-3 text-on-surface placeholder:text-outline-variant focus:ring-1 focus:ring-primary/30 transition-colors text-sm"
                      id="password" minLength={8} title="At least 8 characters, up to 72 UTF-8 bytes" placeholder="8+ characters" type={showPassword ? "text" : "password"} required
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
                  <button className="w-full bg-primary text-on-primary font-body font-medium py-3.5 rounded-full hover:bg-primary-container transition-colors" type="submit">
                      Create account
                  </button>
              </div>
            </form>

            <GoogleSignInButton onError={setError} text="signup_with" />

            
            <div className="mt-8 text-center">
                <p className="text-on-surface-variant text-xs">
                    Already have an account? 
                    <Link to={'/login' + (search === askSearch || search === '?intent=checkout' || search === '?intent=help' ? search : '')} className="text-primary font-medium ml-1 hover:underline underline-offset-4">Sign in</Link>
                </p>
            </div>
          </div>
          
          <p className="text-center mt-6 text-xs text-on-surface-variant">
              Skincare and haircare discovery
          </p>
        </div>
      </main>
    </div>
  );
}

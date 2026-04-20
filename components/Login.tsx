
import React, { useState, useEffect } from 'react';
import { ShieldCheck, Mail, Lock, User as UserIcon, ArrowRight, CheckCircle2, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'User' as 'Admin' | 'User'
  });

  useEffect(() => {
    const existingUsers = localStorage.getItem('copilot_db_users');
    if (!existingUsers) {
      const defaultUsers = [
        {
          name: 'Alex Johnson',
          email: 'admin@copilot.ai',
          password: 'password',
          role: 'Admin',
          id: 'u-default-admin'
        }
      ];
      localStorage.setItem('copilot_db_users', JSON.stringify(defaultUsers));
    }
  }, []);

  // Email validation: must match pattern user@domain.tld
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return emailRegex.test(email);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Validate email format before proceeding
    if (!isValidEmail(formData.email)) {
      setError('Please enter a valid email address (e.g. name@company.com).');
      setIsLoading(false);
      return;
    }
    
    setTimeout(() => {
      const dbUsersJson = localStorage.getItem('copilot_db_users');
      const dbUsers = dbUsersJson ? JSON.parse(dbUsersJson) : [];

      if (isRegistering) {
        if (!formData.name.trim()) {
          setError('Please enter your full name.');
          setIsLoading(false);
          return;
        }
        if (formData.password.length < 6) {
          setError('Password must be at least 6 characters.');
          setIsLoading(false);
          return;
        }
        if (dbUsers.find((u: any) => u.email === formData.email)) {
          setError('An account with this email already exists.');
          setIsLoading(false);
          return;
        }
        const newUser = {
          ...formData,
          id: Math.random().toString(36).substr(2, 9)
        };
        dbUsers.push(newUser);
        localStorage.setItem('copilot_db_users', JSON.stringify(dbUsers));
        onLogin({
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role
        });
      } else {
        const userMatch = dbUsers.find(
          (u: any) => u.email === formData.email && u.password === formData.password
        );
        if (userMatch) {
          onLogin({
            id: userMatch.id,
            name: userMatch.name,
            email: userMatch.email,
            role: userMatch.role
          });
        } else {
          setError('Invalid email or password. Try: admin@copilot.ai / password');
        }
      }
      setIsLoading(false);
    }, 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'var(--surface-bg)' }}>
      {/* Floating orbs */}
      <div className="orb orb-1"></div>
      <div className="orb orb-2"></div>
      <div className="orb orb-3"></div>

      <div className="w-full max-w-md px-6 relative z-10 animate-fade-in-up">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-6 animate-pulse-glow" style={{
            background: 'linear-gradient(135deg, var(--primary-600), var(--primary-800))',
            boxShadow: '0 0 40px rgba(99, 102, 241, 0.3)'
          }}>
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight mb-2" style={{ color: 'var(--text-primary)' }}>
            Decision-Minutes <span className="gradient-text">Copilot</span>
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {isRegistering ? 'Create your account to get started' : 'Welcome back to your AI command center'}
          </p>
        </div>

        {/* Card */}
        <div className="glass-card-static p-8" style={{ boxShadow: 'var(--shadow-lg)' }}>
          {error && (
            <div className="mb-6 p-3 rounded-xl flex items-center gap-3 text-sm animate-scale-in" style={{
              background: 'var(--danger-bg)',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              color: 'var(--danger)'
            }}>
              <AlertCircle size={18} className="shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {isRegistering && (
              <div className="animate-fade-in-up">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserIcon className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                  </div>
                  <input
                    type="text"
                    required
                    className="input-field pl-10"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                </div>
                <input
                  type="email"
                  required
                  pattern="[^\s@]+@[^\s@]+\.[^\s@]{2,}"
                  title="Please enter a valid email (e.g. name@company.com)"
                  className="input-field pl-10"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                </div>
                <input
                  type="password"
                  required
                  className="input-field pl-10"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                />
              </div>
            </div>

            {isRegistering && (
              <div className="animate-fade-in-up">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>Account Role</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['User', 'Admin'] as const).map(role => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setFormData({...formData, role})}
                      className="py-2.5 px-3 rounded-xl text-sm font-semibold transition-all"
                      style={{
                        background: formData.role === role ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.03)',
                        border: formData.role === role ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid var(--surface-border)',
                        color: formData.role === role ? 'var(--primary-400)' : 'var(--text-muted)'
                      }}
                    >
                      {role === 'User' ? 'Project Member' : 'System Admin'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 className="animate-spin h-5 w-5" />
              ) : (
                <>
                  {isRegistering ? 'Create Account' : 'Sign In'}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full" style={{ borderTop: '1px solid var(--surface-border)' }}></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3" style={{ background: 'var(--surface-card)', color: 'var(--text-muted)' }}>Or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button className="btn-ghost flex items-center justify-center gap-2 py-2.5 text-sm">
              <ShieldCheck size={16} /> SSO
            </button>
            <button className="btn-ghost flex items-center justify-center gap-2 py-2.5 text-sm">
              <Mail size={16} /> Google
            </button>
          </div>
        </div>

        {/* Toggle */}
        <p className="mt-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          {isRegistering ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            onClick={() => { setIsRegistering(!isRegistering); setError(null); }}
            className="font-bold hover:underline underline-offset-4 transition-all"
            style={{ color: 'var(--primary-400)' }}
          >
            {isRegistering ? 'Sign in' : 'Create one'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;

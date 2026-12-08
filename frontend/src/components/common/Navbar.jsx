import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tv, Menu, X, ArrowRight } from 'lucide-react';
import { useAuth, getRoleHomeRoute } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101D35] text-white shadow-sm">
            <Tv className="h-5 w-5 text-[#2563EB]" />
          </div>
          <div>
            <span className="text-xl font-extrabold font-display tracking-tight text-[#101D35]">
              Cable<span className="text-[#2563EB]">Connect</span>
            </span>
            <p className="hidden sm:block text-[10px] font-medium uppercase tracking-widest text-slate-400">
              Smart Cable TV Platform
            </p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <a href="#how-it-works" className="hover:text-[#2563EB] transition">How It Works</a>
          <a href="#features" className="hover:text-[#2563EB] transition">Channel Builder</a>
          <a href="#operators" className="hover:text-[#2563EB] transition">For Operators</a>
          <a href="#faq" className="hover:text-[#2563EB] transition">FAQ</a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link to={getRoleHomeRoute(user.role)} className="btn-primary">
                Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
              <button type="button" onClick={logout} className="btn-secondary">
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">Sign In</Link>
              <Link to="/register" className="btn-primary">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden rounded-xl p-2 text-slate-700 hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3">
          <a href="#how-it-works" onClick={() => setOpen(false)} className="block py-1.5 text-sm font-medium text-slate-700">
            How It Works
          </a>
          <a href="#features" onClick={() => setOpen(false)} className="block py-1.5 text-sm font-medium text-slate-700">
            Channel Builder
          </a>
          <a href="#operators" onClick={() => setOpen(false)} className="block py-1.5 text-sm font-medium text-slate-700">
            For Operators
          </a>
          <a href="#faq" onClick={() => setOpen(false)} className="block py-1.5 text-sm font-medium text-slate-700">
            FAQ
          </a>
          <div className="pt-2 flex flex-col gap-2">
            {user ? (
              <Link to={getRoleHomeRoute(user.role)} className="btn-primary w-full">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary w-full">Sign In</Link>
                <Link to="/register" className="btn-primary w-full">Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

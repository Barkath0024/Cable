import { Link } from 'react-router-dom';
import { Tv, ShieldCheck, PhoneCall, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#101D35] text-slate-300 border-t border-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
                <Tv className="h-5 w-5 text-[#2563EB]" />
              </div>
              <span className="text-xl font-extrabold font-display text-white">
                Cable<span className="text-blue-400">Connect</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
              Digitizing local Cable TV operations across India. Empowering subscribers to choose their own channels,
              pay securely online, download GST-ready PDF receipts, and track service tickets transparently.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <ShieldCheck className="h-4 w-4" />
              <span>TRAI-compliant channel pricing & HMAC-verified online payments</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a href="#how-it-works" className="hover:text-white transition">How It Works</a></li>
              <li><a href="#features" className="hover:text-white transition">Channel Selection</a></li>
              <li><a href="#operators" className="hover:text-white transition">Operator Console</a></li>
              <li><Link to="/login" className="hover:text-white transition">Customer Login</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Register Connection</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Support</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-400" />
                <span>support@cableconnect.in</span>
              </li>
              <li className="flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-emerald-400" />
                <span>1800-425-9090 (Toll Free)</span>
              </li>
              <li className="pt-1 text-xs text-slate-500">
                Built for local Cable Operators (LCOs) and digital TV households.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CableConnect Technologies Pvt. Ltd. All rights reserved.</p>
          <p>Smart Digital Cable TV Management Platform</p>
        </div>
      </div>
    </footer>
  );
}

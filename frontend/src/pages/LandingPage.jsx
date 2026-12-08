import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileText,
  Layers,
  MessageSquareWarning,
  ShieldCheck,
  Tv,
  Users,
  Wrench,
  ChevronDown,
  BarChart3,
  Zap,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import ChannelPreviewWidget from '../components/landing/ChannelPreviewWidget';
import ComplaintTrackerPreview from '../components/landing/ComplaintTrackerPreview';
import { fadeUp } from '../utils/motion';

const FAQS = [
  {
    q: 'Do I have to wait for the cable operator to collect cash every month?',
    a: 'No. With CableConnect, you can review your channels, calculate your exact monthly bill including NCF & GST, pay online via UPI/Card/Netbanking, and download your official PDF receipt immediately.',
  },
  {
    q: 'Why do I only see channels offered by my local operator?',
    a: 'Each household is linked to its local Cable Operator (LCO). You automatically see only the active channels, HD upgrades, and value packages supported on your operator’s network.',
  },
  {
    q: 'How are channels activated on my Set-Top Box after online payment?',
    a: 'Once your payment is verified securely on our server, your operator immediately receives an activation ticket in their Set-Top Box Activation Queue to confirm and push your channel entitlements.',
  },
  {
    q: 'How do I report signal issues or missing channels?',
    a: 'Submit a complaint directly from your Customer Dashboard with optional photo attachments. You receive a unique tracking ID and real-time updates as your operator assigns a field technician.',
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB]">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F3F6FB] to-[#F3F6FB] pt-12 pb-20 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              className="lg:col-span-6 space-y-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-[#2563EB]">
                <Zap className="h-3.5 w-3.5" />
                Digitalizing Local Cable TV Operations
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold font-display tracking-tight text-[#101D35] leading-[1.1]">
                Your Cable TV. Your Channels.{' '}
                <span className="text-[#2563EB]">Your Control.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Stop waiting for door-to-door monthly cash collection or endless phone calls. Select only the TV channels
                you watch, pay online in seconds, download GST receipts, and track service complaints live.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link to="/register" className="btn-primary px-6 py-3.5 text-base shadow-lg shadow-blue-600/20">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#features" className="btn-secondary px-6 py-3.5 text-base">
                  Explore Features
                </a>
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-slate-200/80 max-w-lg">
                <div>
                  <p className="text-xl font-extrabold font-display text-[#101D35]">9+</p>
                  <p className="text-xs text-slate-500">Channel Categories</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold font-display text-[#10B981]">100%</p>
                  <p className="text-xs text-slate-500">Verified Receipts</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold font-display text-[#2563EB]">24x7</p>
                  <p className="text-xs text-slate-500">Ticket Tracking</p>
                </div>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <ChannelPreviewWidget />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-white border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">How It Works</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-[#101D35]">
              From Cash Registers to Cloud Simplicity
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Four simple steps connect households and local cable operators seamlessly.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Link Connection',
                desc: 'Register with your mobile number and select your local Cable Operator to get your unique Connection ID.',
                icon: Users,
              },
              {
                step: '02',
                title: 'Pick Channels & Packs',
                desc: 'Browse Tamil, Sports, Movies, Kids & News channels supported by your operator with live NCF + GST calculation.',
                icon: Layers,
              },
              {
                step: '03',
                title: 'Pay & Download PDF',
                desc: 'Complete secure Razorpay online checkout without home visits and download your itemized PDF receipt instantly.',
                icon: CreditCard,
              },
              {
                step: '04',
                title: 'STB Activation & Support',
                desc: 'Your operator confirms Set-Top Box activation and resolves any signal complaints with tracked field visits.',
                icon: CheckCircle2,
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: '-40px' }}
                  custom={idx * 0.08}
                  className="rounded-2xl border border-slate-200 bg-[#F3F6FB]/60 p-6 hover:bg-white hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101D35] text-white">
                      <Icon className="h-5 w-5 text-blue-400" />
                    </div>
                    <span className="text-xs font-extrabold font-mono text-slate-400">{item.step}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold font-display text-[#101D35]">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Customer Benefits */}
      <section id="features" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#10B981]">For Cable Customers</p>
              <h2 className="text-3xl font-extrabold font-display text-[#101D35]">
                Complete Clarity Over Every Rupee & Channel
              </h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                No hidden charges, no duplicate channels, and no lost paper slips. Manage your household TV plan from
                your phone anytime.
              </p>

              <div className="space-y-3 pt-2">
                {[
                  { icon: Tv, text: 'A-la-carte channel selection & curated operator value packs' },
                  { icon: FileText, text: 'Instant itemized PDF payment receipts with GST breakdown' },
                  { icon: MessageSquareWarning, text: 'Photo-enabled complaints with live status & technician details' },
                  { icon: ShieldCheck, text: 'Automatic duplicate-channel & duplicate-payment protection' },
                ].map((b) => {
                  const Icon = b.icon;
                  return (
                    <div key={b.text} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-[#10B981]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <p className="text-sm font-medium text-[#1E293B]">{b.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <ComplaintTrackerPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Operator Benefits */}
      <section id="operators" className="py-16 sm:py-20 bg-[#101D35] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-400">For Local Cable Operators</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold font-display">
                Run Your Cable Network Like a Modern Enterprise
              </h2>
              <p className="mt-3 text-slate-300 text-sm sm:text-base">
                Eliminate manual bill books and missed follow-ups. Collect online payments automatically and manage every
                subscriber, channel, and field technician from one dashboard.
              </p>
            </div>
            <Link to="/register?role=operator" className="btn-primary shrink-0 px-6 py-3">
              Register as Operator <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: BarChart3,
                title: 'Real-Time Revenue & CSV Exports',
                desc: 'Track paid vs. pending customers instantly, filter transactions by date, and export accounting-ready CSV reports.',
              },
              {
                icon: Tv,
                title: 'Channel & STB Activation Queue',
                desc: 'Manage channel prices, custom packages, and confirm paid customer plans onto physical Set-Top Boxes with CAS tracking.',
              },
              {
                icon: Wrench,
                title: 'Technician Dispatch & Resolution',
                desc: 'Receive photo-backed complaints automatically, assign field technicians with visit notes, and notify customers in one click.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.title}
                  whileHover={{ y: -4 }}
                  className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold font-display text-white">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{card.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">FAQ</p>
            <h2 className="mt-2 text-3xl font-extrabold font-display text-[#101D35]">Frequently Asked Questions</h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl border border-slate-200 bg-[#F3F6FB]/50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold text-sm sm:text-base text-[#101D35]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-200/60 pt-3 bg-white">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

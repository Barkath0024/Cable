import { LayoutDashboard, Tv, CreditCard, MessageSquareWarning } from 'lucide-react';

export const CUSTOMER_NAV = [
  { to: '/customer', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/customer/channels', label: 'Channel Builder', icon: Tv },
  { to: '/customer/payments', label: 'Payments & Receipts', icon: CreditCard },
  { to: '/customer/complaints', label: 'Complaints & Support', icon: MessageSquareWarning },
];

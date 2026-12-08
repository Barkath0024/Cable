import {
  LayoutDashboard,
  Users,
  Tv,
  Radio,
  CreditCard,
  MessageSquareWarning,
} from 'lucide-react';

export const OPERATOR_NAV = [
  { to: '/operator', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/operator/customers', label: 'Customers', icon: Users },
  { to: '/operator/channels', label: 'Channels & Packs', icon: Tv },
  { to: '/operator/activations', label: 'STB Activations', icon: Radio },
  { to: '/operator/payments', label: 'Payments & CSV', icon: CreditCard },
  { to: '/operator/complaints', label: 'Complaints', icon: MessageSquareWarning },
];

import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  MessageSquareWarning,
  Settings,
} from 'lucide-react';

export const ADMIN_NAV = [
  { to: '/admin', label: 'Platform Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/operators', label: 'Cable Operators', icon: Building2 },
  { to: '/admin/customers', label: 'All Customers', icon: Users },
  { to: '/admin/transactions', label: 'Transactions', icon: CreditCard },
  { to: '/admin/complaints', label: 'Complaints Monitor', icon: MessageSquareWarning },
  { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
];

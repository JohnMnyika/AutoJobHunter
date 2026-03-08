'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearToken } from '@/lib/api';

const links = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/billing', label: 'Billing' },
  { href: '/onboarding', label: 'Onboarding' },
  { href: '/admin', label: 'Admin' }
];

export default function Nav() {
  const path = usePathname();
  const router = useRouter();

  return (
    <nav className="card p-4 flex items-center justify-between mb-4">
      <div className="font-bold text-xl">AutoJobHunter</div>
      <div className="flex gap-3 items-center">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`px-3 py-1 rounded ${path.startsWith(l.href) ? 'bg-sky-100' : 'bg-gray-100'}`}
          >
            {l.label}
          </Link>
        ))}
        <button
          className="btn bg-red-100"
          onClick={() => {
            clearToken();
            router.push('/login');
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}

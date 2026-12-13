import Link from 'next/link';
import { useRouter } from 'next/router';
import clsx from 'clsx';

export default function Navigation() {
  const router = useRouter();

  const links = [
    { href: '/send', label: 'Send' },
    { href: '/request', label: 'Request' },
    { href: '/dashboard', label: 'Dashboard' },
  ];

  return (
    <nav className="flex gap-1">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={clsx(
            'px-4 py-2 rounded-lg font-medium transition-colors duration-200',
            router.pathname === link.href
              ? 'bg-blue-100 text-blue-700'
              : 'text-gray-700 hover:bg-gray-100'
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

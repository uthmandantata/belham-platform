'use client';

import Link from 'next/link';
import { useSession } from '@supabase/auth-helpers-react';
import { signOut } from '@/app/actions/auth';

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session } = useSession();

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Member Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/member/dashboard" className="text-xl font-bold text-primary-600">
              Belham Member Portal
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/member/dashboard" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Dashboard
              </Link>
              <Link href="/member/bookings" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Bookings
              </Link>
              <Link href="/member/horses" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Horses
              </Link>
              <Link href="/member/matches" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Matches
              </Link>
              <Link href="/member/livery" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Livery
              </Link>
              <Link href="/member/guests" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Guests
              </Link>
              <Link href="/member/clubhouse" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Clubhouse
              </Link>
              <Link href="/member/payments" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Payments
              </Link>
              {session?.user?.user_metadata?.role === 'Coach' && (
                <Link
                  href="/member/coach/dashboard"
                  className="text-sm text-secondary-600 hover:text-secondary-700 font-medium transition-colors"
                >
                  Coach Portal
                </Link>
              )}
              <Link href="/member/profile" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">
                Profile
              </Link>
              {session?.user && (
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main>{children}</main>
    </div>
  );
}
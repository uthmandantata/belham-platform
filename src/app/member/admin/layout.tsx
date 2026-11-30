import Link from 'next/link';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Navigation */}
      <nav className="bg-primary-900 border-b border-primary-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/member/admin/dashboard" className="text-xl font-bold text-white">
              Belham Admin Portal
            </Link>
            <div className="flex items-center gap-4">
              <Link
                href="/member/admin/dashboard"
                className="text-sm text-primary-200 hover:text-white transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/member/admin/members"
                className="text-sm text-primary-200 hover:text-white transition-colors"
              >
                Members
              </Link>
              <Link
                href="/member/admin/events"
                className="text-sm text-primary-200 hover:text-white transition-colors"
              >
                Events
              </Link>
              <Link
                href="/member/admin/payments"
                className="text-sm text-primary-200 hover:text-white transition-colors"
              >
                Payments
              </Link>
              <Link
                href="/member/admin/reports"
                className="text-sm text-primary-200 hover:text-white transition-colors"
              >
                Reports
              </Link>
              <Link
                href="/member/admin/settings"
                className="text-sm text-primary-200 hover:text-white transition-colors"
              >
                Settings
              </Link>
              <Link
                href="/member/dashboard"
                className="text-sm text-primary-200 hover:text-white transition-colors"
              >
                Back to Member Portal
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
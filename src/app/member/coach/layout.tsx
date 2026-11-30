import Link from 'next/link';

export default function CoachLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Coach Navigation */}
      <nav className="bg-secondary-900 border-b border-secondary-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/member/coach/dashboard" className="text-xl font-bold text-white">
              Belham Coach Portal
            </Link>
            <div className="flex items-center gap-4">
              <Link
                href="/member/coach/dashboard"
                className="text-sm text-secondary-200 hover:text-white transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/member/coach/sessions"
                className="text-sm text-secondary-200 hover:text-white transition-colors"
              >
                Sessions
              </Link>
              <Link
                href="/member/coach/horses"
                className="text-sm text-secondary-200 hover:text-white transition-colors"
              >
                Horses
              </Link>
              <Link
                href="/member/coach/members"
                className="text-sm text-secondary-200 hover:text-white transition-colors"
              >
                My Students
              </Link>
              <Link
                href="/member/coach/schedule"
                className="text-sm text-secondary-200 hover:text-white transition-colors"
              >
                Schedule
              </Link>
              <Link
                href="/member/dashboard"
                className="text-sm text-secondary-200 hover:text-white transition-colors"
              >
                Member Portal
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}
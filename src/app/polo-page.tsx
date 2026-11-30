import Link from "next/link";

export default function PoloPage() {
  return (
    <main className="min-h-screen bg-gray-50 antialiased">
      <nav className="px-6 py-4 border-b border-gray-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary-600">
            Belham Equestrian Centre
          </Link>
          <div>
            <Link href="/" className="text-sm text-gray-500 hover:text-primary-600 transition-colors">Home</Link>
            <span className="mx-2 text-primary-600">/</span>
            <Link href="/polo" className="text-sm text-primary-600">Polo</Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4">
              Polo at Belham
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              The sport of kings, accessible to all. Learn polo from experienced coaches at Abuja's premier facility.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow">
              <h2 className="text-2xl font-bold text-primary-900 mb-6">Player Pathway</h2>
              <ol className "list-decimal list-inside space-y-4">
                <li>
                  <h3 className="font-medium">Beginner</h3>
                  <p className="text-gray-600">
                    Introduction to polo fundamentals, horse control, and basic swings. Perfect for those new to the sport.
                  </p>
                </li>
                <li>
                  <h3 className="font-medium">Intermediate</h3>
                  <p className="text-gray-600">
                    Developing chukka play, team formations, and match strategy. For players with some experience.
                  </p>
                </li>
                <li>
                  <h3 className="font-medium">Advanced</h3>
                  <p className="text-gray-600">
                    High-goal play, tournament competition, and professional coaching. For experienced players seeking excellence.
                  </p>
                </li>
              </ol>
            </div>

            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow">
              <h2 className="text-2xl font-bold text-primary-900 mb-6">Practice Sessions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-small text-primary-600">Monday & Wednesday</h4>
                  <p className="text-xs text-gray-500 mt-1">6:00 PM - 8:00 PM</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-small text-primary-600">Saturday</h4>
                  <p className="text-xs text-gray-500 mt-1">10:00 AM - 4:00 PM</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-small text-primary-600">Sunday Chukkas</h4>
                  <p className="text-xs text-gray-500 mt-1">9:00 AM - 1:00 PM</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-12 border-t border-primary-100">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">Tournaments & Events</h2>
            <p className="text-gray-600 mb-4">
              Join our regular tournaments and competitive events throughout the season.
            </p>
            <ul className="space-y-3 text-left max-w-lg mx-auto">
              <li className="flex items-start">
                <svg className="h-5 w-5 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                </svg>
                <span className="ml-3">Spring Tournament</span>
                <span className="ml-auto text-primary-500 text-sm">April 15</span>
              </li>
              <li className="flex items-start">
                <svg className="h-5 w-5 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                </svg>
                <span className="ml-3">Summer Cup</span>
                <span className="ml-auto text-primary-500 text-sm">July 20</span>
              </li>
              <li className="flex items-start">
                <svg className="h-5 w-5 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                </svg>
                <span className="ml-3">Autumn Challenge</span>
                <span className="ml-auto text-primary-500 text-sm">October 10</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
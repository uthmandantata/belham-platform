import Link from "next/link";

export default function FacilitiesPage() {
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
            <Link href="/facilities" className="text-sm text-primary-600">Facilities</Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4">
              Our Facilities
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              World-class equestrian facilities designed for training, competition, and enjoyment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow border-primary-500/10">
              <div className="h-24 w-24 rounded-2xl flex items-center justify-center mb-6 bg-primary-50">
                <svg className="h-10 w-10 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2 4.5C2 3.67 2.67 3 3.5 3h17c.83 0 1 .67 1 1v14c0 .83-.67 1-1 1h-2l-3 9-3-9H3.5c-.83 0-1-.67-1-1v-2l-3-9 3-9H2zM6 15.5c0-.67.55-1 1.2-.9l2.85-1.43a.5.5 0 0 1 .66-.2l1.43 2.85c.44.88 1.09 1.53 1.96 1.53s1.52-.65 1.96-1.53l1.43-2.85a.5.5 0 0 1 .2-.66l-2.85-1.43c-.65-.35-1.1-.89-1.43-1.53L6 14.11V15.5z" />
                  <path d="M9 16.59l3.75 1.95 3.92-4.4 1.36 3.98-5.27 2.86a1.5 1.5 0 0 0 .39 1.39l4.91 2.6a1.5 1.5 0 0 0 1.23 0l4.91-2.6a1.5 1.5 0 0 0-.39-1.38L18 14.59l-3.75 1.95-3.92-4.4-1.36 3.98 5.27 2.86a1.5 1.5 0 0 0-.39 1.38L9 15.11l-5.72 3.08.07.13L9 16.59z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-primary-900">Polo Fields</h3>
              <p className="text-gray-600 mt-3">
                Olympic-standard polo fields with proper goalposts and maintained grass surface. Suitable for practice matches and tournaments.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-start">
                  <svg className="h-4 w-4 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10z" />
                  </svg>
                  2 full-size fields
                </li>
                <li className="flex items-start">
                  <svg className="h-4 w-4 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                  3,500m² each
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow border-primary-500/10">
              <div className="h-24 w-24 rounded-2xl flex items-center justify-center mb-6 bg-primary-50">
                <svg className="h-10 w-10 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-primary-900">Stables</h3>
              <p className="text-gray-600 mt-3">
                Premium horse stabling with 24/7 security, climate control, and professional grooming services.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-start">
                  <svg className="h-4 w-4 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                  20+ stalls
                </li>
                <li className="flex items-start">
                  <svg className="h-4 w-4 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                  24/7 security & grooming
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow border-primary-500/10">
              <div className="h-24 w-24 rounded-2xl flex items-center justify-center mb-6 bg-primary-50">
                <svg className="h-10 w-10 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-primary-900">Arenas</h3>
              <p className="text-gray-600 mt-3">
                Indoor and outdoor arenas with professional-grade sand surface, suitable for year-round training and competition.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex items-start">
                  <svg className="h-4 w-4 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                  Indoor arena: 60m × 40m
                </li>
                <li className="flex items-start">
                  <svg className="h-4 w-4 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                  Outdoor arena: 50m × 30m
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-12 border-t border-gray-200">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">Belham Bistro &amp; Clubhouse</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 bg-primary-50 rounded-xl text-center">
                <div className="text-3xl font-bold text-primary-600">🍽️</div>
                <h4 className="mt-2">Belham Bistro</h4>
                <p className="text-sm text-gray-600">Fine dining with African and international cuisine</p>
              </div>
              <div className="p-4 bg-primary-50 rounded-xl text-center">
                <div className="text-3xl font-bold text-primary-600">🏛️</div>
                <h4 className="mt-2">Long Room</h4>
                <p className="text-sm text-gray-600">Event space for 150+ guests</p>
              </div>
              <div className="p-4 bg-primary-50 rounded-xl text-center">
                <div className="text-3xl font-bold text-primary-600">🎉</div>
                <h4 className="mt-2">Event Hire</h4>
                <p className="text-sm text-gray-600">Weddings, corporate events, celebrations</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
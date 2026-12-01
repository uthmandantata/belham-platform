import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-primary-50 antialiased">
      <nav className="px-6 py-4 border-b border-gray-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary-600">
            Belham Equestrian Centre
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <Link href="/about" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">
              About
            </Link>
            <Link href="/polo" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">
              Polo
            </Link>
            <Link href="/membership" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">
              Membership
            </Link>
            <Link href="/events" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">
              Events
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">
              Login
            </Link>
            <Link href="/become-member" className="bg-primary-600 text-white px-4 py-2 rounded hover:bg-primary-700 transition-colors">
              Become a Member
            </Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4 animate-fade-in-up">
              Welcome to Belham Equestrian Centre
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              Abuja's premier polo and equestrian facility. Join us for training, competition, and community.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="group bg-white rounded-2xl p-6 hover:shadow-2xl transition-shadow animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <div className="h-12 w-12 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-50 transition-colors">
                <svg className="h-6 w-6 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2 4.5C2 3.67 2.67 3 3.5 3h17c.83 0 1 .67 1 1v14c0 .83-.67 1-1 1h-2l-3 9-3-9H3.5c-.83 0-1-.67-1-1v-2l-3-9 3-9H2zM6 15.5c0-.67.55-1 1.2-.9l2.85-1.43a.5.5 0 0 1 .66-.2l1.43 2.85c.44.88 1.09 1.53 1.96 1.53s1.52-.65 1.96-1.53l1.43-2.85a.5.5 0 0 1 .2-.66l-2.85-1.43c-.65-.35-1.1-.89-1.43-1.53L6 14.11V15.5z" />
                  <path d="M9 16.59l3.75 1.95 3.92-4.4 1.36 3.98-5.27 2.86a1.5 1.5 0 0 0 .39 1.39l4.91 2.6a1.5 1.5 0 0 0 1.23 0l4.91-2.6a1.5 1.5 0 0 0-.39-1.38L18 14.59l-3.75 1.95-3.92-4.4-1.36 3.98 5.27 2.86a1.5 1.5 0 0 0-.39 1.38l-4.91 2.6a1.5 1.5 0 0 0-1.23 0l-4.91-2.6a1.5 1.5 0 0 0.39-1.38L9 15.11l-5.72 3.08.07.13L9 16.59z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-primary-900">Polo Training</h3>
              <p className="text-gray-600 mt-2">Learn polo from experienced coaches. Private and group lessons available.</p>
            </div>

            <div className="group bg-white rounded-2xl p-6 hover:shadow-2xl transition-shadow animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
              <div className="h-12 w-12 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-50 transition-colors">
                <svg className="h-6 w-6 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-primary-900">Facilities</h3>
              <p className="text-gray-600 mt-2">Polo fields, stables, arenas, clubhouse and Belham Bistro.</p>
            </div>

            <div className="group bg-white rounded-2xl p-6 hover:shadow-2xl transition-shadow animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
              <div className="h-12 w-12 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-50 transition-colors">
                <svg className="h-6 w-6 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-primary-900">Events</h3>
              <p className="text-gray-600 mt-2">Matches, tournaments, training days and social events.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-6 py-12 bg-secondary-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-primary-900 mb-4">Our Horses</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Beautiful polo horses ready for training, matches, and livery.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Horse cards will be populated dynamically */}
          </div>
        </div>
      </section>
    </main>
  );
}
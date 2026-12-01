import Link from "next/link";

export default function EventsPage() {
  // Sample events - in production these would come from Supabase
  const events = [
    {
      id: "1",
      title: "Spring Tournament",
      date: "April 15, 2026",
      type: "Tournament",
      description: "Annual spring polo tournament with competitive matches",
    },
    {
      id: "2",
      title: "Summer Clinic",
      date: "June 20, 2026",
      type: "Clinic",
      description: "Polo clinic with guest coaches and skill development",
    },
    {
      id: "3",
      title: "Autumn Match",
      date: "October 10, 2026",
      type: "Match",
      description: "Autumn series matches between teams",
    },
    {
      id: "4",
      title: "Winter Social",
      date: "December 15, 2026",
      type: "Social",
      description: "Year-end social gathering and awards ceremony",
    },
  ];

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
            <Link href="/events" className="text-sm text-primary-600">Events</Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4">
              Upcoming Events
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Join our events throughout the season. All skill levels welcome.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <div
                key={event.id}
                className="bg-white rounded-2xl p-6 hover:shadow-2xl transition-shadow border-l-4 border-primary-500"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-primary-900">
                      {event.title}
                    </h3>
                    <p className="text-primary-500 text-sm">
                      {event.date}
                    </p>
                  </div>
                  <span className="text-sm text-gray-500">{event.type}</span>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {event.description}
                </p>
                <Link
                  href="/events/register"
                  className="mt-4 inline-block bg-primary-600 text-white px-4 py-2 rounded hover:bg-primary-700 transition-colors text-sm">
                  Register
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-12 pt-12 border-t border-gray-200">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">
              Event Calendar
            </h2>
            <p className="text-gray-600 text-sm">
              View our full event calendar and never miss a match or tournament.
            </p>
            <ul className="grid grid-cols-2 gap-4 text-sm">
              <li className="flex items-center">
                <svg className="h-4 w-4 text-primary-500 mr-2" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                </svg>
                Weekly matches every Saturday
              </li>
              <li className="flex items-center">
                <svg className="h-4 w-4 text-primary-500 mr-2" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                </svg>
                Monthly tournaments
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
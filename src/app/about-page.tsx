import Link from "next/link";

export default function AboutPage() {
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
            <Link href="/about" className="text-sm text-primary-600">About</Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4">
              About Belham Equestrian Centre
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Abuja's premier polo and equestrian facility, located in Karsana. We offer world-class training, competition facilities, and a vibrant community for riders and polo enthusiasts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow">
              <h2 className="text-2xl font-bold text-primary-900 mb-6">Our Story</h2>
              <p className="text-gray-600 leading-relaxed">
                Belham Equestrian Centre was founded with a vision to bring world-class polo and equestrian training to Abuja. Since our inception, we've grown from a small training facility to a premier centre featuring Olympic-standard facilities, experienced coaches, and a thriving community of riders and polo players.
              </p>
              <ul className="mt-6 space-y-3">
                <li className="flex items-start">
                  <svg className="h-5 w-5 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5zm0 4.5a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5zm7.5 0a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5z" />
                  </svg>
                  <span className="ml-3">Premier Polo Facility</span>
                </li>
                <li className="flex items-start">
                  <svg className="h-5 w-5 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10z" />
                  </svg>
                  <span className="ml-3">Experienced Coaches</span>
                </li>
                <li className="flex items-start">
                  <svg className="h-5 w-5 text-primary-500 mt-1 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                  <span className="ml-3">Community Focused</span>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow">
              <h2 className="text-2xl font-bold text-primary-900 mb-6">Our Facilities</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h4 className="font-medium">Polo Fields</h4>
                  <p className="text-sm text-gray-600">Olympic-standard polo fields</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h4 className="font-medium">Stables</h4>
                  <p className="text-sm text-gray-600">Premium horse stabling</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h4 className="font-medium">Arenas</h4>
                  <p className="text-sm text-gray-600">Indoor and outdoor arenas</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <h4 className="font-medium">Clubhouse</h4>
                  <p className="text-sm text-gray-600">Events and social gatherings</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-12 border-t border-gray-200">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">Meet the Team</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Team members will be populated */}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
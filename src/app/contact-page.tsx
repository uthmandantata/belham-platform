import Link from "next/link";

export default function ContactPage() {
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
            <Link href="/contact" className="text-sm text-primary-600">Contact</Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4">
              Contact Us
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Get in touch with Belham Equestrian Centre. We'd love to hear from you.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow">
              <div className="h-12 w-12 rounded-2xl flex items-center justify-center mb-6 bg-primary-50">
                <svg className="h-6 w-6 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2 4.5C2 3.67 2.67 3 3.5 3h17c.83 0 1 .67 1 1v14c0 .83-.67 1-1 1h-2l-3 9-3-9H3.5c-.83 0-1-.67-1-1v-2l-3-9 3-9H2zM6 15.5c0-.67.55-1 1.2-.9l2.85-1.43a.5.5 0 0 1 .66-.2l1.43 2.85c.44.88 1.09 1.53 1.96 1.53s1.52-.65 1.96-1.53l1.43-2.85a.5.5 0 0 1 .2-.66l-2.85-1.43c-.65-.35-1.1-.89-1.43-1.53L6 14.11V15.5z" />
                  <path d="M9 16.59l3.75 1.95 3.92-4.4 1.36 3.98-5.27 2.86a1.5 1.5 0 0 0 .39 1.39l4.91 2.6a1.5 1.5 0 0 0 1.23 0l4.91-2.6a1.5 1.5 0 0 0-.39-1.38L18 14.59l-3.75 1.95-3.92-4.4-1.36 3.98 5.27 2.86a1.5 1.5 0 0 0-.39-1.38L9 15.11l-5.72 3.08.07.13L9 16.59z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-primary-900 mb-3">Address</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Belham Equestrian Centre
                <br />
                Plot 45, Aso Rock Extension
                <br />
                Kuje Area Council
                <br />
                Abuja, FCT
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow">
              <div className="h-12 w-12 rounded-2xl flex items-center justify-center mb-6 bg-primary-50">
                <svg className="h-6 w-6 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2 3h2v4H2V3zm5.12 2h8.76c.77 0 1.41.33 1.83.83L16.5 17h3.05l3.43-6.25c.42-.76.04-1.82-.73-2.25l-2.16-1.17-2.07 1.08L9.71 4.68c-.45.26-.88.57-1.22.83L5.12 7.56c-.36-.5-.01-1.16.68-1.48l2.19-1.07zm1.46 12.36l-1.66-2.86h-3.86l-1.65 2.86h3.86zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-primary-900 mb-3">Phone</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                +234 815 555 7890
                <br />
                +234 815 555 7891
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow">
              <div className="h-12 w-12 rounded-2xl flex items-center justify-center mb-6 bg-primary-50">
                <svg className="h-6 w-6 text-primary-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm16 4h-12v7h12V8zm-8 7h2v4h-2v-4zm-4-4h2v2h-2v-2zm8-6h2v4h-2V8z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-primary-900 mb-3">Email</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                info@belham.ecentre.ng
              </p>
              <p className="text-gray-600 text-sm leading-relaxed">
                events@belham.ecentre.ng
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-12 hover:shadow-2xl transition-shadow max-w-lg mx-auto">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">Send a Message</h2>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full px-4 py-3 rounded border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Subject"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  rows={4}
                  className="w-full px-4 py-3 rounded border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  required
                  placeholder="Your message..."
                ></textarea>
              </div>
              <button
                type="submit"
                className="w-full bg-primary-600 text-white px-6 py-3 rounded hover:bg-primary-700 transition-colors text-semibold"
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
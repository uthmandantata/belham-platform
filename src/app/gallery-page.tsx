import Link from "next/link";

export default function GalleryPage() {
  // Sample gallery images - in production these would come from Supabase storage
  const images = [
    {
      id: "1",
      url: "/placeholder.svg?height=400&width=600&text=Polo+Match",
      category: "Polo",
      description: "Intense polo match action",
    },
    {
      id: "2",
      url: "/placeholder.svg?height=400&width=600&text=Training+Session",
      category: "Training",
      description: "Polo training session",
    },
    {
      id: "3",
      url: "/placeholder.svg?height=400&width=600&text=Stables",
      category: "Facilities",
      description: "Premium horse stabling",
    },
    {
      id: "4",
      url: "/placeholder.svg?height=400&width=600&text=Clubhouse+Exterior",
      category: "Events",
      description: "Belham Clubhouse exterior",
    },
    {
      id: "5",
      url: "/placeholder.svg?height=400&width=600&text=Player+Portrait",
      category: "Portraits",
      description: "Player portrait",
    },
    {
      id: "6",
      url: "/placeholder.svg?height=400&width=600&text=Gallery+Event",
      category: "Events",
      description: "Gallery event at Belham",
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
            <Link href="/gallery" className="text-sm text-primary-600">Gallery</Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4">
              Gallery
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Photos from polo matches, training sessions, and Belham events.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {images.map((image) => (
              <div
                key={image.id}
                className="bg-white rounded-2xl overflow-hidden hover:shadow-2xl transition-shadow border"
              >
                <img
                  src={image.url}
                  alt={image.description}
                  className="w-full h-48 object-cover"
                />
                <div className="p-4">
                  <h3 className="text-primary-600 font-medium">{image.category}</h3>
                  <p className="text-sm text-gray-600 mt-1">{image.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 pt-12 border-t border-gray-200">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">
              Filter by Category
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <button className="flex-1 bg-primary-50 text-primary-600 rounded-full px-4 py-2 text-sm">
                All
              </button>
              <button className="flex-1 bg-white rounded-full px-4 py-2 text-sm text-gray-600 border border-gray-200">
                Polo
              </button>
              <button className="flex-1 bg-white rounded-full px-4 py-2 text-sm text-gray-600 border border-gray-200">
                Training
              </button>
              <button className="flex-1 bg-white rounded-full px-4 py-2 text-sm text-gray-600 border border-gray-200">
                Events
              </button>
              <button className="flex-1 bg-white rounded-full px-4 py-2 text-sm text-gray-600 border border-gray-200">
                Facilities
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
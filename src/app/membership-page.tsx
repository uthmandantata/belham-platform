import Link from "next/link";

export default function MembershipPage() {
  // Sample membership plans - in production these would come from Supabase
  const plans = [
    {
      name: "Playing Member",
      price: "₦500,000/year",
      benefits: ["Full pitch access", "Training sessions", "Tournament participation", "Team selection"],
      eligibility: "Active players",
      isActive: true,
    },
    {
      name: "Associate Member",
      price: "₦200,000/year",
      benefits: ["Facility access", "Social events", "Gallery access", "Bistro discounts"],
      eligibility: "Polo enthusiasts & supporters",
      isActive: true,
    },
    {
      name: "Student Member",
      price: "₦100,000/year",
      benefits: ["Training sessions", "Facility access", "Mentorship program"],
      eligibility: "Students under 25",
      isActive: true,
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
            <Link href="/membership" className="text-sm text-primary-600">Membership</Link>
          </div>
        </div>
      </nav>

      <section className="px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-primary-900 mb-4">
              Membership Plans
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Join Belham Equestrian Centre and become part of Abuja's premier polo community. Choose the plan that fits your goals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {plans.map((plan, index) => (
              <div
                key={index}
                className={`bg-white rounded-2xl p-8 hover:shadow-2xl transition-shadow ${
                  plan.isActive ? "" : "opacity-50 cursor-not-allowed"
                }`}
              >
                <div className="h-12 w-12 rounded-xl flex items-center justify-center mb-6 ${
                  plan.isActive
                    ? "bg-primary-50"
                    : "bg-gray-100"
                } transition-colors">
                  <svg
                    className="h-6 w-6 text-primary-600"
                    viewBox="0 0 24 24"
                    fill={plan.isActive ? "currentColor" : "gray-300"}
                  >
                    <path d="M12 3l5 5-1.41 1.41L12 12l-2.09 2.09a1 1 0 0 1-1.41-.5l2.41-2.41-1.41-1.41L12 12l-1.98-1.98a1 1 0 0 1-.5-1.41L8.59 9.59 5.96 6.96a1 1 0 0 1 0-1.41l2.12-2.12 3.86 3.86 1.41-1.41L12 12l1.78 1.78 1.41-1.41a1 1 0 0 1 1.41 0l3.79 3.79 1.41-1.41a1 1 0 0 1 0 1.41L13.41 15.41l1.98 1.98zm0-2c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10-4.48-10-10-10zM12 5.25a6.75 6.75 0 1 1 0 13.5 6.75 6.75 0 0 1 0-13.5z" />
                  </svg>
                </svg>
                </div>
                <h3 className="text-2xl font-bold text-primary-900 mb-3">
                  {plan.name}
                </h3>
                <p className="text-3xl font-bold text-primary-600 mb-4">
                  {plan.price}
                </p>
                <ul className="list-disc list-inside space-y-2 text-gray-600">
                  {plan.benefits.map((benefit, i) => (
                    <li key={i}>
                      <span className="text-primary-600 font-medium" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <Link
                    href="/become-member"
                    className="bg-primary-600 text-white px-6 py-3 rounded hover:bg-primary-700 transition-colors text-semibold"
                  >
                    Apply Now
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 pt-12 border-t border-gray-200">
            <h2 className="text-2xl font-bold text-primary-900 mb-6">
              How to Join
            </h2>
            <ol className "list-decimal list-inside space-y-4 max-w-lg mx-auto">
              <li>
                <p className="font-medium">Submit an application</p>
                <p className="text-gray-600 mt-1">
                  Complete the online application form or visit our admin office.
                </p>
              </li>
              <li>
                <p className="font-medium">Review process</p>
                <p className="text-gray-600 mt-1">
                  Our team reviews your application and eligibility for the selected plan.
                </p>
              </li>
              <li>
                <p className="font-medium">Account setup</p>
                <p className="text-gray-600 mt-1">
                  Once approved, create your member portal account and start exploring.
                </p>
              </li>
              <li>
                <p className="font-medium">Start enjoying benefits</p>
                <p className="text-gray-600 mt-1">
                  Immediately access your membership benefits and book your first session.
                </p>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </main>
  );
}
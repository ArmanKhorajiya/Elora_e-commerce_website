import Link from "next/link";

const supportOptions = [
  {
    icon: "📦",
    title: "Order Support",
    description:
      "Check your order status and find information about cancellations or returns.",
    link: "/orders",
    linkText: "View My Orders",
  },
  {
    icon: "🛍️",
    title: "Product Assistance",
    description:
      "Explore our product collection and find details about available products.",
    link: "/products",
    linkText: "Browse Products",
  },
  {
    icon: "👤",
    title: "Account Assistance",
    description:
      "Access your account to manage your profile and shopping activities.",
    link: "/login",
    linkText: "Go to Login",
  },
];

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-16 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <section className="mb-12 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Contact Us
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
            How Can We Help You?
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-gray-600">
            We want your shopping experience to be simple and convenient. Choose
            the section below to get help with your shopping activities.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {supportOptions.map((option) => (
            <div
              key={option.title}
              className="flex flex-col rounded-2xl border border-gray-200 bg-white p-7 shadow-sm"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                {option.icon}
              </div>

              <h2 className="text-xl font-bold text-gray-900">
                {option.title}
              </h2>

              <p className="mt-3 flex-1 leading-7 text-gray-600">
                {option.description}
              </p>

              <Link
                href={option.link}
                className="mt-6 inline-flex font-semibold text-indigo-600 transition hover:text-indigo-800"
              >
                {option.linkText} →
              </Link>
            </div>
          ))}
        </section>

        <section className="mt-10 rounded-2xl bg-gray-950 px-8 py-10 text-center text-white">
          <h2 className="text-2xl font-bold">Thank You for Choosing Us</h2>

          <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-400">
            We appreciate your interest in our store. Continue exploring our
            products and enjoy your shopping experience.
          </p>

          <Link
            href="/products"
            className="mt-6 inline-flex rounded-xl bg-white px-6 py-3 font-semibold text-gray-900 transition hover:bg-gray-200"
          >
            Explore Products
          </Link>
        </section>
      </div>
    </main>
  );
}

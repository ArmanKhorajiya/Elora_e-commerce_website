import Link from "next/link";

const sections = [
  {
    title: "1. Account Usage",
    content:
      "Users are responsible for providing accurate information when creating an account. Keep your login credentials secure and do not share your account with others.",
  },
  {
    title: "2. Products and Information",
    content:
      "We aim to display accurate product names, descriptions, prices, images, availability, and other details. Product availability and stock may change over time.",
  },
  {
    title: "3. Orders",
    content:
      "When you place an order, it is initially marked as Pending. Orders may be confirmed, rejected, shipped, or cancelled according to the store's order management process.",
  },
  {
    title: "4. Payment",
    content:
      "Cash on Delivery (COD) is the available payment method. Payment is collected when the order is delivered. No online payment gateway is used.",
  },
  {
    title: "5. Cancellations",
    content:
      "Users can request cancellation while an order is Pending or Confirmed. Cancellation is not available once an order has been shipped.",
  },
  {
    title: "6. Returns",
    content:
      "Users can request a return within 7 days after delivery. Return requests are reviewed by the administrator and may be approved or rejected.",
  },
  {
    title: "7. Product Reviews",
    content:
      "Only users who have received a product through a delivered order can submit a review. Users may manage their own reviews.",
  },
  {
    title: "8. Changes to These Terms",
    content:
      "These terms may be updated when store features or policies change. Users should review this page periodically for updates.",
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-16 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <section className="mb-12 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Legal Information
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
            Terms and Conditions
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-gray-600">
            Please read these terms before using our store and placing an order.
          </p>
        </section>

        <section className="space-y-5">
          {sections.map((section) => (
            <div
              key={section.title}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
            >
              <h2 className="text-lg font-bold text-gray-900">
                {section.title}
              </h2>

              <p className="mt-3 leading-7 text-gray-600">{section.content}</p>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-2xl bg-gray-950 px-8 py-10 text-center text-white">
          <h2 className="text-2xl font-bold">Ready to Shop?</h2>

          <p className="mx-auto mt-3 max-w-xl leading-7 text-gray-400">
            Explore our products and enjoy a convenient shopping experience.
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

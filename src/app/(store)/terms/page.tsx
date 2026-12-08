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
    <main className="min-h-screen bg-[#080E1C] px-4 py-16 text-[#FBF9F4] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <section className="mb-14 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#C5A880]">
            ELORA Policies
          </p>

          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
            Terms & <span className="text-[#C5A880]">Conditions</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-[#FBF9F4]/65">
            Please read these terms before using our store and placing an order.
            They explain the basic conditions for using ELORA.
          </p>
        </section>

        <section className="space-y-4">
          {sections.map((section) => (
            <article
              key={section.title}
              className="rounded-2xl border border-[#C5A880]/20 bg-[#101A2C] p-6 transition hover:border-[#C5A880]/45 sm:p-8"
            >
              <h2 className="text-lg font-semibold text-[#C5A880]">
                {section.title}
              </h2>

              <p className="mt-3 leading-7 text-[#FBF9F4]/70">
                {section.content}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-[#C5A880]/25 bg-[#101A2C] px-8 py-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
            Explore ELORA
          </p>

          <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">
            Ready to Discover Something New?
          </h2>

          <p className="mx-auto mt-4 max-w-xl leading-7 text-[#FBF9F4]/60">
            Continue exploring our products and enjoy your shopping experience.
          </p>

          <Link
            href="/products"
            className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#C5A880] px-7 py-3.5 font-semibold text-[#0A1124] transition hover:bg-[#D7C29E]"
          >
            Explore Products <span aria-hidden="true">→</span>
          </Link>
        </section>
      </div>
    </main>
  );
}

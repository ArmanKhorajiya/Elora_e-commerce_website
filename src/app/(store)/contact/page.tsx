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
    <main className="min-h-screen bg-[#080E1C] px-4 py-16 text-[#FBF9F4] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <section className="mb-14 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#C5A880]">
            Contact ELORA
          </p>

          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
            How Can We <span className="text-[#C5A880]">Help You?</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-[#FBF9F4]/65">
            Have a question about your shopping experience? Find the right
            support section below or contact us directly.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {supportOptions.map((option) => (
            <div
              key={option.title}
              className="flex flex-col rounded-2xl border border-[#C5A880]/20 bg-[#101A2C] p-7 transition hover:-translate-y-1 hover:border-[#C5A880]/55"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#C5A880]/20 bg-[#C5A880]/10 text-2xl">
                {option.icon}
              </div>

              <h2 className="text-xl font-semibold text-[#FBF9F4]">
                {option.title}
              </h2>

              <p className="mt-3 flex-1 leading-7 text-[#FBF9F4]/60">
                {option.description}
              </p>

              <Link
                href={option.link}
                className="mt-6 inline-flex items-center gap-2 font-semibold text-[#C5A880] transition hover:text-[#E0CBA8]"
              >
                {option.linkText} →
              </Link>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-[#C5A880]/25 bg-[#101A2C] p-8 sm:p-10">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A880]">
              Get in touch
            </p>

            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">
              We&apos;d Like to Hear From You
            </h2>

            <p className="mt-3 leading-7 text-[#FBF9F4]/60">
              Contact us using the details below.
            </p>
          </div>

          <div className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2">
            <a
              href="mailto:armankhorajiyask@gmail.com"
              className="rounded-xl border border-[#C5A880]/20 bg-[#0A1124] p-5 transition hover:border-[#C5A880]/60"
            >
              <span className="text-2xl">✉️</span>
              <p className="mt-3 text-sm text-[#FBF9F4]/50">Email us</p>
              <p className="mt-1 break-all font-medium text-[#C5A880]">
                armankhorajiyask@gmail.com
              </p>
            </a>

            <a
              href="tel:7869248648"
              className="rounded-xl border border-[#C5A880]/20 bg-[#0A1124] p-5 transition hover:border-[#C5A880]/60"
            >
              <span className="text-2xl">📞</span>
              <p className="mt-3 text-sm text-[#FBF9F4]/50">Call us</p>
              <p className="mt-1 font-medium text-[#C5A880]">+91 7869248648</p>
            </a>
          </div>
        </section>

        <div className="mt-8 text-center">
          <Link
            href="/products"
            className="inline-flex items-center gap-3 rounded-full bg-[#C5A880] px-7 py-3.5 font-semibold text-[#0A1124] transition hover:bg-[#D7C29E]"
          >
            Continue Shopping <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

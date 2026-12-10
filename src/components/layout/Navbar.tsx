"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";

import { useWishlist } from "@/content/WishlistContext";
import {
  useCart,
  flushCartSync,
  suspendCartSync,
  resumeCartSync,
} from "@/content/CartContext";
import { useCartStore } from "@/lib/stores/cart.store";

function EloraWordmark() {
  return (
    <div className="relative flex items-center">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-3 -inset-y-1.5 rounded-full bg-[#C5A880]/0 blur-md transition-all duration-500 group-hover:bg-[#C5A880]/12"
      />
      <svg
        viewBox="0 0 350 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-9 w-auto text-[#C5A880] transition-colors duration-300 group-hover:text-[#FBF9F4] sm:h-10 md:h-11"
        aria-hidden="true"
      >
        {/* E */}
        <path
          d="M49 19.5v39h23c5 0 7.5-2 8-5h3c-.5 5-1.5 8.5-2.5 10H31V14.5h45.5c1-1.5 1.5-5 2.5-9h3c-.5 3-3 5-8 5H49Zm0 16h13c3.5 0 5-1.5 5.5-3.5h3c-.5 3.5-1.5 6.5-2 8h-19.5"
          fill="currentColor"
        />
        {/* L */}
        <path
          d="M102 14.5V58.5h23.5c4.5 0 7-1.5 7.5-4h3.5c-.5 4-1.5 7-2 9h-44V14.5h11.5"
          fill="currentColor"
        />
        {/* O */}
        <path
          d="M172.5 12.5c16.5 0 28.5 11 28.5 26.5s-12 26.5-28.5 26.5c-16.5 0-28.5-11-28.5-26.5S156 12.5 172.5 12.5Zm0 4.5c-11.5 0-16.5 9-16.5 22s5 22 16.5 22 16.5-9 16.5-22-5-22-16.5-22Z"
          fill="currentColor"
        />
        {/* R */}
        <path
          d="M228 14.5v49h-11.5V14.5H238c9.5 0 16 4.5 16 12.5 0 6.5-4 10.5-10.5 12.5 5.2 1.4 8.2 4.6 11.2 11.2 2.4 5.2 5.4 9.6 9.8 12.3l-1.2 2.2c-5.4-1.4-9.2-5.4-13-12.6-3.2-6-5.8-8.8-12.6-9.1H228Zm0 23.5h9c4.5 0 7.5-2.5 7.5-7s-3-7-7.5-7h-9v14Z"
          fill="currentColor"
        />
        {/* A */}
        <path
          d="M298.5 14.5h3l23 49h-11.5l-4-9.5H283l-4 9.5H268l23.5-49c2-5.5 5.5-5.5 7 0Zm-11.5 32H307l-9.5-23-10.5 23Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4.5 w-4.5">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="m16 16 4 4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M20.8 8.8c0 4.2-8.8 10-8.8 10s-8.8-5.8-8.8-10a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M5 8h14l0.8 13H4.2L5 8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.5V6a3 3 0 0 1 6 0v2.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <circle cx="12" cy="7.5" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M5 19.5a7 7 0 0 1 14 0"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`h-3.5 w-3.5 transition-transform duration-300 ${
        open ? "rotate-180" : "rotate-0"
      }`}
    >
      <path
        d="m6 9 6 6 6-6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5.5 w-5.5">
      {open ? (
        <path
          d="M6 6l12 12M18 6L6 18"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M4 7h16M4 12h16M4 17h16"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

const QUICK_SEARCH_TAGS = [
  { label: "New Arrivals", href: "/#new-arrivals" },
  { label: "All Products", href: "/products" },
  { label: "Categories", href: "/categories" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const { wishlistIds } = useWishlist();
  const { totalQuantity } = useCart();
  const { data: session, status } = useSession();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const desktopSearchContainerRef = useRef<HTMLDivElement | null>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement | null>(null);
  const accountMenuContainerRef = useRef<HTMLDivElement | null>(null);

  const user =
    session?.user &&
    (session.user.role === "user" || session.user.role === "admin")
      ? session.user
      : null;

  const authLoading = status === "loading";
  const isAdmin = user?.role === "admin";

  const isAdminAccountPage =
    pathname === "/profile" ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/wishlist");

  const isAdminMode =
    isAdmin && (pathname.startsWith("/admin") || isAdminAccountPage);
  const wishlistCount = user ? wishlistIds.length : 0;

  useEffect(() => {
    function handleScroll() {
      const y = window.scrollY;
      setScrolled(y > 16);

      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setScrollProgress(Math.min(100, Math.max(0, (y / docHeight) * 100)));
      } else {
        setScrollProgress(0);
      }
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      desktopSearchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setAccountMenuOpen(false);
        setMobileMenuOpen(false);
        setLogoutConfirmOpen(false);
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTypingField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (
        !isAdminMode &&
        ((event.key === "/" && !isTypingField) ||
          ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k"))
      ) {
        event.preventDefault();
        setAccountMenuOpen(false);
        setSearchOpen(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAdminMode]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        searchOpen &&
        desktopSearchContainerRef.current &&
        !desktopSearchContainerRef.current.contains(target)
      ) {
        setSearchOpen(false);
      }
      if (
        accountMenuOpen &&
        accountMenuContainerRef.current &&
        !accountMenuContainerRef.current.contains(target)
      ) {
        setAccountMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [searchOpen, accountMenuOpen]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMobileMenuOpen(false);
      setAccountMenuOpen(false);
      setSearchOpen(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  async function handleLogout() {
    try {
      setLoggingOut(true);

      await flushCartSync();
      suspendCartSync();

      await signOut({
        redirect: false,
        callbackUrl: "/login",
      });

      useCartStore.getState().clearCart();

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      resumeCartSync();

      alert(
        "Unable to log out safely. Your cart has been preserved. Please try again.",
      );

      setLoggingOut(false);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const search = searchInput.trim();
    setMobileMenuOpen(false);
    setSearchOpen(false);

    if (search) {
      router.push(`/products?search=${encodeURIComponent(search)}`);
    } else {
      router.push("/products");
    }
  }

  const navLinks = isAdminMode
    ? [
        { label: "DASHBOARD", href: "/admin" },
        { label: "PRODUCTS", href: "/admin/products" },
        { label: "ORDERS", href: "/admin/orders" },
        { label: "USERS", href: "/admin/users" },
        { label: "REVIEWS", href: "/admin/reviews" },
        { label: "ANALYTICS", href: "/admin/analytics" },
      ]
    : [
        { label: "HOME", href: "/" },
        { label: "SHOP", href: "/products" },
        { label: "CATEGORIES", href: "/categories" },
        { label: "NEW ARRIVALS", href: "/#new-arrivals" },
      ];

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    if (href === "/admin") return pathname === "/admin";
    if (href === "/#new-arrivals") return false;
    if (href === "/products") return pathname === "/products";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const iconLinkClass =
    "group/icon relative flex h-10 w-10 items-center justify-center rounded-full text-[#FBF9F4]/85 transition-all duration-300 hover:bg-[#C5A880]/15 hover:text-[#C5A880] active:scale-95 focus:outline-none focus:ring-1 focus:ring-[#C5A880]/40";

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-all duration-300 backdrop-blur-md ${
          scrolled
            ? "border-[#C5A880]/30 bg-[#0A1124]/98 shadow-[0_10px_34px_rgba(0,0,0,0.42)]"
            : "border-[#C5A880]/20 bg-[#0A1124]/92 shadow-[0_6px_28px_rgba(0,0,0,0.25)]"
        }`}
      >
        {/* Single-Row Flagship Bar */}
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-all duration-300 sm:px-6 lg:px-12 ${
            scrolled ? "h-19 sm:h-20" : "h-20 sm:h-22"
          }`}
        >
          {/* Left: Brand Wordmark */}
          <Link
            href={isAdminMode ? "/admin" : "/"}
            aria-label="ELORA Home"
            onClick={() => setMobileMenuOpen(false)}
            className="group flex shrink-0 items-center py-1 focus:outline-none"
          >
            <EloraWordmark />
          </Link>

          {/* Center: Inline Navigation Links (Desktop) */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-7 lg:flex xl:gap-9"
          >
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`group relative py-2 text-[11.5px] font-semibold tracking-[0.22em] transition-colors duration-300 uppercase ${
                    active
                      ? "text-[#C5A880]"
                      : "text-[#FBF9F4]/80 hover:text-[#C5A880]"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute bottom-0 left-0 right-0 h-0.5 origin-center bg-[#C5A880] transition-transform duration-300 ease-out ${
                      active
                        ? "scale-x-100"
                        : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Admin shortcut to storefront */}
          {/* Role-aware side switch */}
          {isAdmin && (
            <Link
              href={isAdminMode ? "/" : "/admin"}
              className="hidden shrink-0 items-center rounded-sm border border-[#C5A880]/55 px-3 py-2 text-[10px] font-semibold tracking-[0.16em] text-[#C5A880] uppercase transition-all duration-300 hover:bg-[#C5A880] hover:text-[#0A1124] sm:inline-flex"
            >
              {isAdminMode ? "Go to User Side" : "Go to Admin Side"}
            </Link>
          )}

          {/* Right: Expandable Search + Actions + Auth */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {!isAdminMode && (
              <div
                ref={desktopSearchContainerRef}
                className="relative hidden items-center md:flex"
              >
                <div
                  className={`flex items-center overflow-hidden rounded-full border transition-all duration-300 ${
                    searchOpen
                      ? "mr-1 w-64 border-[#C5A880]/55 bg-[#111B33] px-3.5 py-2 opacity-100"
                      : "w-0 border-transparent bg-transparent px-0 py-0 opacity-0"
                  }`}
                >
                  <form
                    onSubmit={handleSearch}
                    className="flex w-full items-center gap-1.5"
                  >
                    <input
                      ref={desktopSearchInputRef}
                      type="search"
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                      placeholder="Search ELORA... (/)"
                      aria-label="Search products"
                      className="w-full min-w-0 bg-transparent text-xs text-[#FBF9F4] placeholder:text-[#FBF9F4]/40 focus:outline-none"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          desktopSearchInputRef.current?.focus();
                        }}
                        aria-label="Clear search query"
                        className="shrink-0 text-[#FBF9F4]/50 transition-colors hover:text-[#C5A880]"
                      >
                        <ClearIcon />
                      </button>
                    )}
                  </form>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setSearchOpen((prev) => !prev);
                  }}
                  aria-label="Toggle search bar"
                  aria-expanded={searchOpen}
                  title="Search (Press /)"
                  className={`${iconLinkClass} ${
                    searchOpen ? "bg-[#C5A880]/15 text-[#C5A880]" : ""
                  }`}
                >
                  <SearchIcon />
                </button>

                {searchOpen && !searchInput.trim() && (
                  <div className="absolute right-0 top-12 w-64 rounded-md border border-[#C5A880]/25 bg-[#0D162B]/98 p-3 shadow-[0_14px_34px_rgba(0,0,0,0.45)] backdrop-blur-md">
                    <p className="mb-2 text-[9.5px] font-semibold tracking-[0.2em] text-[#FBF9F4]/45 uppercase">
                      Quick Explore
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_SEARCH_TAGS.map((tag) => (
                        <Link
                          key={tag.href}
                          href={tag.href}
                          onClick={() => setSearchOpen(false)}
                          className="rounded-full border border-[#C5A880]/30 bg-[#111B33] px-2.5 py-1 text-[10px] font-medium tracking-wider text-[#FBF9F4]/85 transition-colors hover:border-[#C5A880] hover:text-[#C5A880]"
                        >
                          {tag.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isAdminMode && (
              <>
                <Link
                  href="/wishlist"
                  title="Wishlist"
                  aria-label={`Wishlist, ${wishlistCount} items`}
                  className={iconLinkClass}
                >
                  <span className="transition-transform duration-300 group-hover/icon:scale-110">
                    <HeartIcon />
                  </span>
                  {wishlistCount > 0 && (
                    <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5A880] px-1 text-[9px] font-bold text-[#0A1124] transition-transform duration-300 group-hover/icon:scale-110">
                      {wishlistCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/cart"
                  title="Shopping Bag"
                  aria-label={`Shopping bag, ${totalQuantity} items`}
                  className={iconLinkClass}
                >
                  <span className="transition-transform duration-300 group-hover/icon:scale-110">
                    <BagIcon />
                  </span>
                  {totalQuantity > 0 && (
                    <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5A880] px-1 text-[9px] font-bold text-[#0A1124] transition-transform duration-300 group-hover/icon:scale-110">
                      {totalQuantity}
                    </span>
                  )}
                </Link>
              </>
            )}

            <div className="mx-1.5 hidden h-6 w-px bg-[#C5A880]/20 sm:block" />

            {authLoading ? (
              <span className="px-2 text-[10px] tracking-[0.18em] text-[#FBF9F4]/50 uppercase">
                Checking...
              </span>
            ) : user ? (
              <div
                ref={accountMenuContainerRef}
                className="relative flex items-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setAccountMenuOpen((prev) => !prev);
                  }}
                  aria-label="Account menu"
                  aria-expanded={accountMenuOpen}
                  className="flex items-center gap-1.5 rounded-full border border-[#C5A880]/50 bg-[#C5A880]/15 py-1 pl-1 pr-2 text-[#C5A880] transition-all duration-300 hover:border-[#C5A880] hover:bg-[#C5A880]/25 focus:outline-none"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C5A880]/20 text-xs font-bold tracking-wider text-[#C5A880]">
                    {initials}
                  </span>
                  <ChevronDownIcon open={accountMenuOpen} />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 top-12 w-56 rounded-md border border-[#C5A880]/30 bg-[#0D162B]/98 py-2 shadow-[0_16px_40px_rgba(0,0,0,0.5)] backdrop-blur-md">
                    <div className="border-b border-[#C5A880]/15 px-4 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-[#FBF9F4]">
                          {user.name || "ELORA Member"}
                        </p>
                        {isAdmin && (
                          <span className="rounded-sm bg-[#C5A880]/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#C5A880] uppercase">
                            Admin
                          </span>
                        )}
                      </div>
                      {user.email && (
                        <p className="mt-0.5 truncate text-[11px] text-[#FBF9F4]/50">
                          {user.email}
                        </p>
                      )}
                    </div>

                    <div className="py-1">
                      <Link
                        href="/profile"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 text-xs tracking-wider text-[#FBF9F4]/85 transition-colors hover:bg-[#C5A880]/10 hover:text-[#C5A880]"
                      >
                        My Profile
                      </Link>
                      <Link
                        href="/orders"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 text-xs tracking-wider text-[#FBF9F4]/85 transition-colors hover:bg-[#C5A880]/10 hover:text-[#C5A880]"
                      >
                        My Orders
                      </Link>
                      <Link
                        href="/wishlist"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-4 py-2 text-xs tracking-wider text-[#FBF9F4]/85 transition-colors hover:bg-[#C5A880]/10 hover:text-[#C5A880]"
                      >
                        Saved Wishlist ({wishlistCount})
                      </Link>
                    </div>

                    <div className="border-t border-[#C5A880]/15 px-3 pt-2 pb-1">
                      <button
                        type="button"
                        onClick={() => setLogoutConfirmOpen(true)}
                        disabled={loggingOut}
                        className="w-full rounded-sm border border-[#C5A880]/45 py-1.5 text-[10px] font-semibold tracking-[0.2em] text-[#C5A880] uppercase transition-all duration-300 hover:bg-[#C5A880] hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {loggingOut ? "Exiting..." : "Logout"}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(true)}
                  disabled={loggingOut}
                  className="hidden rounded-sm border border-[#C5A880]/50 px-3.5 py-2 text-[10px] font-semibold tracking-[0.2em] text-[#C5A880] uppercase transition-all duration-300 hover:bg-[#C5A880] hover:text-[#0A1124] disabled:cursor-not-allowed disabled:opacity-50 md:inline-block"
                >
                  {loggingOut ? "Exiting..." : "Logout"}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  title="My Account"
                  aria-label="Login to your account"
                  className={`${iconLinkClass} sm:hidden`}
                >
                  <UserIcon />
                </Link>

                <Link
                  href="/login"
                  className="rounded-sm bg-[#C5A880] px-4 py-2 text-[10px] font-bold tracking-[0.2em] text-[#0A1124] uppercase transition-all duration-300 hover:bg-[#FBF9F4]"
                >
                  Login
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className={`${iconLinkClass} lg:hidden`}
            >
              <MenuIcon open={mobileMenuOpen} />
            </button>
          </div>
        </div>

        {/* Scroll Progress Hairline */}
        <div aria-hidden="true" className="h-[1.5px] w-full bg-transparent">
          <div
            className="h-full bg-linear-to-r from-[#A88958] via-[#C5A880] to-[#E5CFA8] transition-[width] duration-150 ease-out"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* Collapsible Mobile & Tablet Drawer */}
        <div
          className={`overflow-hidden border-t border-[#C5A880]/15 bg-[#0D162B] transition-all duration-300 ease-out lg:hidden ${
            mobileMenuOpen
              ? "max-h-120 opacity-100"
              : "max-h-0 border-t-0 opacity-0"
          }`}
        >
          <div className="space-y-4 px-4 py-5 sm:px-6">
            {!isAdminMode && (
              <form
                onSubmit={handleSearch}
                className="flex items-center rounded-sm border border-[#C5A880]/30 bg-[#0A1124] px-3.5 py-2.5 focus-within:border-[#C5A880]"
              >
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="min-w-0 flex-1 bg-transparent text-xs text-[#FBF9F4] placeholder:text-[#FBF9F4]/40 focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput("")}
                    aria-label="Clear search query"
                    className="ml-1.5 text-[#FBF9F4]/50 transition-colors hover:text-[#C5A880]"
                  >
                    <ClearIcon />
                  </button>
                )}
                <button
                  type="submit"
                  aria-label="Search"
                  className="ml-2 text-[#C5A880]"
                >
                  <SearchIcon />
                </button>
              </form>
            )}

            <nav
              aria-label="Mobile navigation"
              className="flex flex-col divide-y divide-[#C5A880]/10"
            >
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`py-3 text-xs font-semibold tracking-[0.2em] uppercase transition-colors ${
                      active
                        ? "text-[#C5A880]"
                        : "text-[#FBF9F4]/80 hover:text-[#C5A880]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {isAdmin && (
              <Link
                href={isAdminMode ? "/" : "/admin"}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-sm border border-[#C5A880]/45 px-4 py-3 text-center text-[10px] font-semibold tracking-[0.2em] text-[#C5A880] uppercase transition-colors hover:bg-[#C5A880] hover:text-[#0A1124]"
              >
                {isAdminMode ? "Go to User Side" : "Go to Admin Side"}
              </Link>
            )}

            {user && (
              <div className="flex items-center gap-2.5 pt-1 sm:hidden">
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-sm border border-[#C5A880]/35 py-2.5 text-center text-[10px] font-semibold tracking-[0.2em] text-[#FBF9F4]/90 uppercase transition-colors hover:border-[#C5A880] hover:text-[#C5A880]"
                >
                  My Profile
                </Link>
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(true)}
                  disabled={loggingOut}
                  className="flex-1 rounded-sm border border-[#C5A880]/50 py-2.5 text-[10px] font-semibold tracking-[0.2em] text-[#C5A880] uppercase transition-colors hover:bg-[#C5A880] hover:text-[#0A1124] disabled:opacity-50"
                >
                  {loggingOut ? "Exiting..." : "Logout"}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      {/* Logout Confirmation Modal */}
      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          onClick={() => {
            if (!loggingOut) setLogoutConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            className="w-full max-w-md rounded-2xl border border-[#C5A880]/30 bg-[#0D162B] p-7 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#C5A880]/30 bg-[#C5A880]/10 text-xl text-[#C5A880]">
              !
            </div>

            <h2
              id="logout-modal-title"
              className="text-xl font-semibold text-[#FBF9F4]"
            >
              Confirm Logout
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#FBF9F4]/60">
              Are you sure you want to log out of your ELORA account?
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutConfirmOpen(false)}
                className="rounded-sm border border-[#C5A880]/40 px-5 py-3 text-xs font-semibold tracking-wider text-[#FBF9F4] transition hover:bg-white/5 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loggingOut}
                onClick={async () => {
                  setLogoutConfirmOpen(false);
                  await handleLogout();
                }}
                className="rounded-sm bg-[#C5A880] px-5 py-3 text-xs font-bold tracking-wider text-[#0A1124] transition hover:bg-[#D7C29E] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loggingOut ? "Logging Out..." : "Continue Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

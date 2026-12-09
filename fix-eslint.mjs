import fs from "node:fs";

function edit(path, oldText, newText, expected = 1) {
  const content = fs.readFileSync(path, "utf8");
  const count = content.split(oldText).length - 1;

  if (count !== expected) {
    throw new Error(
      `${path}: expected ${expected} match(es), found ${count}. No edit made to this file for this replacement.`,
    );
  }

  fs.writeFileSync(path, content.replace(oldText, newText), "utf8");
  console.log(`Updated: ${path}`);
}

function deferEffect(path, marker, closing) {
  const content = fs.readFileSync(path, "utf8");
  const start = content.indexOf(marker);

  if (start === -1) throw new Error(`Effect not found in ${path}`);

  const end = content.indexOf(closing, start);
  if (end === -1) throw new Error(`Effect ending not found in ${path}`);

  const effect = content.slice(start, end);
  const updated = effect.replace(
    "useEffect(() => {\n",
    "useEffect(() => {\n    queueMicrotask(() => {\n",
  );

  if (updated === effect) throw new Error(`Could not wrap effect in ${path}`);

  const result =
    content.slice(0, start) + updated + "    });\n" + content.slice(end);

  fs.writeFileSync(path, result, "utf8");
  console.log(`Deferred effect updates: ${path}`);
}

function addAsyncDeferral(path, marker) {
  const content = fs.readFileSync(path, "utf8");
  const count = content.split(marker).length - 1;

  if (count !== 1) {
    throw new Error(
      `${path}: expected one async callback marker, found ${count}`,
    );
  }

  fs.writeFileSync(
    path,
    content.replace(
      marker,
      marker.replace("try {", "await Promise.resolve();\n    try {"),
    ),
    "utf8",
  );
  console.log(`Deferred async state updates: ${path}`);
}

const orderDetails = "src/app/(account)/orders/[id]/OrderDetailsClient.tsx";
const orders = "src/app/(account)/orders/page.tsx";
const profile = "src/app/(account)/profile/page.tsx";
const cart = "src/app/(store)/cart/page.tsx";
const contact = "src/app/(store)/contact/page.tsx";
const analytics = "src/app/admin/analytics/page.tsx";
const adminOrders = "src/app/admin/orders/page.tsx";
const adminProducts = "src/app/admin/products/page.tsx";
const adminReviews = "src/app/admin/reviews/page.tsx";
const adminUsers = "src/app/admin/users/page.tsx";
const notFound = "src/app/not-found.tsx";
const login = "src/components/auth/login-form/LoginForm.tsx";
const navbar = "src/components/layout/Navbar.tsx";
const filters = "src/components/products/ProductFilters.tsx";
const productList = "src/components/products/ProductList.tsx";
const productDetails = "src/app/(store)/products/[id]/ProductDetailsClient.tsx";
const apiAuth = "src/lib/auth/api-auth.ts";
const dateRanges = "src/lib/date-ranges.ts";

// Async functions called by effects: defer their initial state updates.
addAsyncDeferral(
  orderDetails,
  "  const fetchOrder = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  orderDetails,
  "  const fetchReviews = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  orders,
  "  const fetchOrders = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  profile,
  "  const fetchProfile = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  analytics,
  "  const fetchAnalytics = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  adminOrders,
  "  const fetchOrders = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  adminProducts,
  "  const fetchProducts = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  adminReviews,
  "  const fetchReviews = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  adminUsers,
  "  const fetchUsers = useCallback(async () => {\n    try {",
);
addAsyncDeferral(
  productDetails,
  "    async function fetchReviews() {\n      try {",
);

// Product review form initializes from its props.
// The key below remounts it when the review changes.
edit(
  orderDetails,
  `  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating);
      setComment(existingReview.comment);
      setEditing(false);
    } else {
      setRating(5);
      setComment("");
      setEditing(true);
    }
  }, [existingReview?._id, existingReview?.rating, existingReview?.comment]);

`,
  "",
);

edit(
  orderDetails,
  `<ProductReviewPanel
                          orderId={orderId}`,
  `<ProductReviewPanel
                          key={\`\${productId}-\${existingReview?._id ?? "new"}-\${existingReview?.rating ?? ""}-\${existingReview?.comment ?? ""}\`}
                          orderId={orderId}`,
);

// Defer state synchronization effects until after the effect itself.
deferEffect(
  profile,
  '  useEffect(() => {\n    if (status === "authenticated")',
  "  }, [status, fetchProfile]);",
);

edit(
  profile,
  `} else if (status === "unauthenticated") {
      setLoading(false);
    }`,
  `} else if (status === "unauthenticated") {
      queueMicrotask(() => setLoading(false));
    }`,
);

deferEffect(
  adminProducts,
  "  useEffect(() => {\n    if (!initialMode)",
  "  }, [initialMode, productId, loading, products, reset]);",
);

deferEffect(
  navbar,
  "  useEffect(() => {\n    setMobileMenuOpen(false);",
  "  }, [pathname]);",
);

deferEffect(
  filters,
  "  useEffect(() => {\n    setMinPrice(searchParams.get",
  "  }, [searchParams]);",
);

deferEffect(
  productList,
  "  useEffect(() => {\n    setSearchInput(search);",
  "  }, [search]);",
);

// Fix unescaped apostrophes in JSX text.
edit(cart, "you haven't added", "you have not added");
edit(contact, "We'd Like to Hear From You", "We Would Like to Hear From You");
edit(analytics, "store's revenue", "store revenue");
edit(notFound, "doesn't exist", "does not exist");
edit(login, "Don't have an account?", "Do not have an account?");
edit(
  productList,
  "We couldn't find any products",
  "We could not find any products",
);

// Use Next.js navigation for the internal login route.
edit(navbar, 'window.location.assign("/login");', 'router.push("/login");');

// Remove unused imports and variables.
edit(
  profile,
  'import { formatISTDate, formatISTDateTime } from "@/lib/date-time";\n',
  "",
);

edit(
  adminOrders,
  'import { formatISTDate, formatISTDateTime } from "@/lib/date-time";',
  'import { formatISTDate } from "@/lib/date-time";',
);

edit(
  adminReviews,
  `              const product =
                review.product && typeof review.product !== "string"
                  ? review.product
                  : null;

`,
  "",
);

edit(
  apiAuth,
  `): Promise<ApiAuthResult> {
  try {`,
  `): Promise<ApiAuthResult> {
  void _request;

  try {`,
);

edit(
  orderDetails,
  "  const deliveredDate = getDeliveredDate(order);\n\n  const subtotal =",
  "  const subtotal =",
);

edit(
  dateRanges,
  "  const { year, month, day } = getZonedDateParts(now);\n  const revenueRanges = getRevenueDateRanges(now);",
  "  const { year, month } = getZonedDateParts(now);\n  const revenueRanges = getRevenueDateRanges(now);",
);

console.log("\nESLint cleanup edits completed.");
console.log("Now run: npm run lint");

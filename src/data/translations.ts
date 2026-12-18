import type { Lang } from "@/types/store";

export const UI_COPY: Record<
  Lang,
  {
    brandName: string;
    brandSub: string;
    searchPlaceholder: string;
    walletLabel: string;
    storeTab: string;
    ordersTab: string;
    topBuyersTab: string;
    accountTab: string;
    supportTab: string;
    inStock: string;
    instant: string;
    manual: string;
    auto: string;
    buyNow: string;
    quickOrder: string;
    selectPackage: string;
    autoCodeNoticeTitle: string;
    autoCodeNoticeBody: string;
    totalLabel: string;
    confirmOrder: string;
    insufficientWallet: string;
    orderPlacedTitle: string;
    orderPlacedAutoBody: string;
    orderPlacedPendingBody: string;
    digitalCodeLabel: string;
    copyCode: string;
    copied: string;
    viewOrders: string;
    close: string;
    resetFilters: string;
    noResultsTitle: string;
    noResultsBody: string;
    topUpWallet: string;
    chooseDepositMethod: string;
    depositAmount: string;
    confirmDeposit: string;
    transactionsTitle: string;
    allOrders: string;
    pendingOrders: string;
    processingOrders: string;
    completedOrders: string;
    rejectedOrders: string;
    leaderboardTitle: string;
    leaderboardSub: string;
    ordersCountLabel: string;
    totalSpendLabel: string;
    orderInputError: string;
    bestSellers: string;
    featuredDrops: string;
  }
> = {
  ar: {
    brandName: "متجر أدرين",
    brandSub: "ADREN STORE",
    searchPlaceholder: "ابحث عن ببجي، ستيم، تيليجرام، ChatGPT...",
    walletLabel: "المحفظة",
    storeTab: "المتجر",
    ordersTab: "الطلبات",
    topBuyersTab: "الصدارة",
    accountTab: "الحساب",
    supportTab: "الدعم",
    inStock: "متوفر",
    instant: "فوري",
    manual: "يدوي",
    auto: "تلقائي",
    buyNow: "طلب سريع",
    quickOrder: "شراء الآن",
    selectPackage: "اختر الباقة / الفئة",
    autoCodeNoticeTitle: "تسليم كود رقمي تلقائي فوري",
    autoCodeNoticeBody: "يظهر الكود مباشرة عند الدفع ويُحفظ داخل سجل طلباتك.",
    totalLabel: "الإجمالي المستحق",
    confirmOrder: "ادفع من المحفظة",
    insufficientWallet: "رصيد المحفظة غير كافٍ — اشحن محفظتك للمتابعة",
    orderPlacedTitle: "تم تأكيد طلبك بنجاح",
    orderPlacedAutoBody: "تم حجز الكود الرقمي وتسليمه فوراً من الخزنة.",
    orderPlacedPendingBody: "تم استلام الطلب وهو الآن في قائمة التنفيذ الفوري.",
    digitalCodeLabel: "الأكواد الرقمية المسلمة",
    copyCode: "نسخ الكود",
    copied: "تم النسخ",
    viewOrders: "عرض في الطلبات",
    close: "إغلاق",
    resetFilters: "إعادة ضبط الفلاتر",
    noResultsTitle: "لم يتم العثور على منتجات مطابقة",
    noResultsBody: "جرّب البحث باسم آخر أو اختر تصنيف الكل.",
    topUpWallet: "تقديم طلب إيداع رصيد",
    chooseDepositMethod: "وسيلة الدفع المعتمدة",
    depositAmount: "المبلغ المطلوب شحنه (USD)",
    confirmDeposit: "إرسال طلب الإيداع للمراجعة",
    transactionsTitle: "السجل المالي (Ledger)",
    allOrders: "الكل",
    pendingOrders: "قيد الانتظار",
    processingOrders: "قيد التنفيذ",
    completedOrders: "مكتمل",
    rejectedOrders: "مرفوض ومسترد",
    leaderboardTitle: "صدارة المشترين",
    leaderboardSub: "أعلى الحسابات الموثقة إنفاقاً في المتجر",
    ordersCountLabel: "طلب",
    totalSpendLabel: "إجمالي المشتريات",
    orderInputError: "يرجى تعبئة الحقل المطلوب أولاً",
    bestSellers: "الأكثر مبيعاً",
    featuredDrops: "إصدارات مميزة",
  },
  en: {
    brandName: "ADREN STORE",
    brandSub: "متجر أدرين",
    searchPlaceholder: "Search PUBG, Steam, Telegram, ChatGPT...",
    walletLabel: "Wallet",
    storeTab: "Store",
    ordersTab: "Orders",
    topBuyersTab: "Leaderboard",
    accountTab: "Account",
    supportTab: "Support",
    inStock: "In Stock",
    instant: "Instant",
    manual: "Manual",
    auto: "Auto",
    buyNow: "Quick Buy",
    quickOrder: "Order Now",
    selectPackage: "Select Package / Tier",
    autoCodeNoticeTitle: "Instant Auto-Code Delivery",
    autoCodeNoticeBody: "Your key unlocks immediately upon checkout and stays in Orders.",
    totalLabel: "Total Due",
    confirmOrder: "Pay via Wallet",
    insufficientWallet: "Insufficient wallet balance — please top up to continue.",
    orderPlacedTitle: "Order Confirmed",
    orderPlacedAutoBody: "Digital voucher code claimed atomically and ready below.",
    orderPlacedPendingBody: "Order queued cleanly for instant fulfillment.",
    digitalCodeLabel: "Delivered Digital Key(s)",
    copyCode: "Copy Key",
    copied: "Copied",
    viewOrders: "View Orders",
    close: "Close",
    resetFilters: "Reset Filters",
    noResultsTitle: "No matching products",
    noResultsBody: "Try another keyword or switch back to All categories.",
    topUpWallet: "Submit Deposit Request",
    chooseDepositMethod: "Approved Payment Channel",
    depositAmount: "Deposit Amount (USD)",
    confirmDeposit: "Submit Deposit for Review",
    transactionsTitle: "Financial Ledger",
    allOrders: "All",
    pendingOrders: "Pending",
    processingOrders: "Processing",
    completedOrders: "Completed",
    rejectedOrders: "Rejected & Refunded",
    leaderboardTitle: "Top Buyers Leaderboard",
    leaderboardSub: "Top verified customer accounts across ADREN STORE",
    ordersCountLabel: "orders",
    totalSpendLabel: "Total Volume",
    orderInputError: "Please fill the required target field first",
    bestSellers: "Best Sellers",
    featuredDrops: "Featured Drops",
  },
};

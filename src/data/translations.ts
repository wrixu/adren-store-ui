import { Lang } from "@/types/store";

export const UI_COPY: Record<
  Lang,
  {
    brandName: string;
    brandSub: string;
    exchangeLabel: string;
    searchPlaceholder: string;
    walletLabel: string;
    storeTab: string;
    ordersTab: string;
    topBuyersTab: string;
    apiTab: string;
    accountTab: string;
    inStock: string;
    instant: string;
    manual: string;
    auto: string;
    buyNow: string;
    quickOrder: string;
    selectPackage: string;
    playerIdLabel: string;
    playerIdPlaceholder: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    verify: string;
    verifying: string;
    verifiedBadge: string;
    useDemoId: string;
    autoCodeNoticeTitle: string;
    autoCodeNoticeBody: string;
    paymentMethodLabel: string;
    totalLabel: string;
    confirmOrder: string;
    insufficientWallet: string;
    orderPlacedTitle: string;
    orderPlacedAutoBody: string;
    orderPlacedManualBody: string;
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
    completedOrders: string;
    pendingOrders: string;
    leaderboardTitle: string;
    leaderboardSub: string;
    ordersCountLabel: string;
    totalSpendLabel: string;
    streakLabel: string;
    daysSuffix: string;
    orderIdError: string;
    bestSellers: string;
    featuredDrops: string;
    expressIdTitle: string;
    expressIdSub: string;
    chooseGame: string;
    instantCheckout: string;
    backToIndex: string;
  }
> = {
  ar: {
    brandName: "متجر أدرين",
    brandSub: "ADREN STORE",
    exchangeLabel: "1$ = 15,200 ل.س",
    searchPlaceholder: "ابحث عن ببجي، ستيم، تيليجرام، ChatGPT...",
    walletLabel: "المحفظة",
    storeTab: "المتجر",
    ordersTab: "الطلبات",
    topBuyersTab: "الصدارة",
    apiTab: "API",
    accountTab: "الحساب",
    inStock: "متوفر",
    instant: "فوري",
    manual: "يدوي",
    auto: "تلقائي",
    buyNow: "طلب سريع",
    quickOrder: "شراء الآن",
    selectPackage: "اختر الباقة / الفئة",
    playerIdLabel: "معرّف اللاعب (Player ID)",
    playerIdPlaceholder: "مثال: 5148920341",
    usernameLabel: "معرّف الحساب (@Username)",
    usernamePlaceholder: "مثال: @adren_user",
    verify: "تحقق",
    verifying: "جارٍ التحقق...",
    verifiedBadge: "حساب موثّق",
    useDemoId: "تعبئة ID تجريبي",
    autoCodeNoticeTitle: "تسليم كود رقمي تلقائي فوري",
    autoCodeNoticeBody: "يظهر الكود مباشرة في شاشة التأكيد وقسم الطلبات فور الدفع.",
    paymentMethodLabel: "اختر وسيلة الدفع",
    totalLabel: "الإجمالي المستحق",
    confirmOrder: "تأكيد وإتمام الطلب",
    insufficientWallet: "رصيد المحفظة غير كافٍ — اختر وسيلة أخرى أو اشحن المحفظة",
    orderPlacedTitle: "تم تأكيد طلبك بنجاح",
    orderPlacedAutoBody: "تمت المعالجة الفورية وتنفيذ الطلب عبر نظام أدرين المؤتمت.",
    orderPlacedManualBody: "تم استلام الطلب وهو قيد المراجعة اليدوية (5-10 دقائق).",
    digitalCodeLabel: "الكود الرقمي المسلّم",
    copyCode: "نسخ الكود",
    copied: "تم النسخ",
    viewOrders: "عرض في الطلبات",
    close: "إغلاق",
    resetFilters: "إعادة ضبط الفلاتر",
    noResultsTitle: "لم يتم العثور على منتجات مطابقة",
    noResultsBody: "جرّب البحث باسم آخر أو اختر تصنيف الكل.",
    topUpWallet: "شحن رصيد المحفظة",
    chooseDepositMethod: "طريقة الإيداع",
    depositAmount: "اختر المبلغ",
    confirmDeposit: "إضافة رصيد تجريبي",
    transactionsTitle: "سجل العمليات المالية",
    allOrders: "الكل",
    completedOrders: "مكتمل",
    pendingOrders: "قيد المعالجة",
    leaderboardTitle: "صدارة المشترين",
    leaderboardSub: "أعلى الحسابات تفاعلاً وإنفاقاً خلال هذا الشهر",
    ordersCountLabel: "طلب",
    totalSpendLabel: "إجمالي المشتريات",
    streakLabel: "سلسلة نشطة",
    daysSuffix: "يوم",
    orderIdError: "يرجى إدخال معرّف صالح أولاً",
    bestSellers: "الأكثر مبيعاً",
    featuredDrops: "إصدارات مميزة",
    expressIdTitle: "الشحن الفوري بالـ ID",
    expressIdSub: "تحقق مباشر من اسم اللاعب واشحن خلال ثوانٍ",
    chooseGame: "اختر اللعبة",
    instantCheckout: "شحن فوري",
    backToIndex: "النسخ",
  },
  en: {
    brandName: "ADREN STORE",
    brandSub: "متجر أدرين",
    exchangeLabel: "1 USD = 15,200 SYP",
    searchPlaceholder: "Search PUBG, Steam, Telegram, ChatGPT...",
    walletLabel: "Wallet",
    storeTab: "Store",
    ordersTab: "Orders",
    topBuyersTab: "Top Buyers",
    apiTab: "API",
    accountTab: "Account",
    inStock: "In Stock",
    instant: "Instant",
    manual: "Manual",
    auto: "Auto",
    buyNow: "Quick Buy",
    quickOrder: "Order Now",
    selectPackage: "Select Package / Tier",
    playerIdLabel: "Player ID",
    playerIdPlaceholder: "e.g. 5148920341",
    usernameLabel: "Target @Username",
    usernamePlaceholder: "e.g. @adren_user",
    verify: "Verify",
    verifying: "Checking...",
    verifiedBadge: "Verified",
    useDemoId: "Fill Demo ID",
    autoCodeNoticeTitle: "Instant Auto-Code Delivery",
    autoCodeNoticeBody: "Your digital code reveals immediately after checkout and stays saved in Orders.",
    paymentMethodLabel: "Payment Method",
    totalLabel: "Total Due",
    confirmOrder: "Confirm & Pay",
    insufficientWallet: "Insufficient wallet balance — choose another method or top up.",
    orderPlacedTitle: "Order Confirmed",
    orderPlacedAutoBody: "Processed automatically via ADREN instant fulfillment engine.",
    orderPlacedManualBody: "Submitted for manual verification (typically 5-10 minutes).",
    digitalCodeLabel: "Delivered Digital Code",
    copyCode: "Copy Code",
    copied: "Copied",
    viewOrders: "View in Orders",
    close: "Close",
    resetFilters: "Reset Filters",
    noResultsTitle: "No matching products",
    noResultsBody: "Try a different keyword or switch back to All categories.",
    topUpWallet: "Top Up Wallet",
    chooseDepositMethod: "Deposit Channel",
    depositAmount: "Select Amount",
    confirmDeposit: "Add Mock Balance",
    transactionsTitle: "Ledger & Transactions",
    allOrders: "All",
    completedOrders: "Completed",
    pendingOrders: "Processing",
    leaderboardTitle: "Top Buyers Leaderboard",
    leaderboardSub: "Highest volume verified accounts this month",
    ordersCountLabel: "orders",
    totalSpendLabel: "Total Volume",
    streakLabel: "Streak",
    daysSuffix: "d",
    orderIdError: "Please enter a valid target ID first",
    bestSellers: "Best Sellers",
    featuredDrops: "Featured Drops",
    expressIdTitle: "Instant ID Top-Up",
    expressIdSub: "Verify player profile live and top up in seconds",
    chooseGame: "Select Game",
    instantCheckout: "Instant Checkout",
    backToIndex: "Versions",
  },
};

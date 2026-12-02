import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isRealMode } from '../api';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  BookmarkCheck,
  Check,
  ClipboardList,
  Droplet,
  Globe,
  Heart,
  Home,
  Info,
  LayoutGrid,
  Lock,
  MessageCircle,
  Minus,
  Moon,
  Phone,
  Plus,
  RefreshCw,
  Repeat,
  ShoppingCart,
  Star,
  Sun,
  Tag,
  Trash2,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LOGO } from '../api';
import { getProductName } from '../i18n';
import { syncTelegramBackButton, triggerHaptic } from '../telegram';
import type { TabId, ToastItem } from '../types';
import {
  formatSom,
  getPromoBoxPrice,
} from '../utils/catalog';
import { HomeView } from '../views/HomeView';
import { ListRowsSkeleton } from './Skeletons';
import { CoachMarkSpotlight, PillButton, RollingNumber, TweenSom } from './V4Primitives';
import { SheetsAndModals } from './SheetsAndModals';

// Sahifalar kerak bo'lganda yuklanadi (ilova tezroq ochiladi)
const lazyNamed = <T extends Record<string, any>>(load: () => Promise<T>, name: keyof T) =>
  React.lazy(() => load().then((m) => ({ default: m[name] as React.ComponentType<any> })));
const CartView = lazyNamed(() => import('../views/CartView'), 'CartView');
const CatalogView = lazyNamed(() => import('../views/CatalogView'), 'CatalogView');
const ShelfView = lazyNamed(() => import('../views/ShelfView'), 'ShelfView');
const PromoView = lazyNamed(() => import('../views/PromoView'), 'PromoView');
const loadOrders = () => import('../views/OrdersAndTrackView');
const OrderDetailView = lazyNamed(loadOrders, 'OrderDetailView');
const OrdersView = lazyNamed(loadOrders, 'OrdersView');
const SuccessView = lazyNamed(loadOrders, 'SuccessView');
const TrackView = lazyNamed(loadOrders, 'TrackView');
const loadProfile = () => import('../views/ProfileAndSubViews');
const AboutView = lazyNamed(loadProfile, 'AboutView');
const ChatView = lazyNamed(loadProfile, 'ChatView');
const FavoritesView = lazyNamed(loadProfile, 'FavoritesView');
const FinanceView = lazyNamed(loadProfile, 'FinanceView');
const MonthlyReportView = lazyNamed(loadProfile, 'MonthlyReportView');
const NotifView = lazyNamed(loadProfile, 'NotifView');
const ProfileView = lazyNamed(loadProfile, 'ProfileView');
const ProfitCalculatorView = lazyNamed(loadProfile, 'ProfitCalculatorView');
const ShopView = lazyNamed(loadProfile, 'ShopView');

function ToastIcon({ icon }: { icon: ToastItem['icon'] }) {
  const cls = 'w-[18px] h-[18px]';
  switch (icon) {
    case 'cart':
      return <ShoppingCart className={cls} strokeWidth={1.5} />;
    case 'bell':
      return <Bell className={cls} strokeWidth={1.5} />;
    case 'chat':
      return <MessageCircle className={cls} strokeWidth={1.5} />;
    case 'heart':
      return <Heart className={cls} strokeWidth={1.5} />;
    case 'lock':
      return <Lock className={cls} strokeWidth={1.5} />;
    case 'phone':
      return <Phone className={cls} strokeWidth={1.5} />;
    case 'globe':
      return <Globe className={cls} strokeWidth={1.5} />;
    case 'info':
      return <Info className={cls} strokeWidth={1.5} />;
    case 'repeat':
      return <Repeat className={cls} strokeWidth={1.5} />;
    case 'star':
      return <Star className={cls} strokeWidth={1.5} />;
    default:
      return <Check className={cls} strokeWidth={1.5} />;
  }
}

export const AppShell: React.FC = () => {
  const {
    tab,
    page,
    navDirection,
    cart,
    shelf,
    getShelfNeed,
    hasCountedToday,
    products,
    productsById,
    checkoutQuote,
    discountNudge,
    monthTotal,
    cartCount,
    unreadNotifCount,
    selectedOrderId,
    shop,
    session,
    darkMode,
    isOnline,
    loadError,
    retryLoad,
    refreshingOrders,
    refreshOrders,
    lang,
    t,
    toast,
    undoSnackbar,
    dismissUndoSnackbar,
    operatorBanner,
    dismissOperatorBanner,
    activeCoach,
    dismissCoach,
    goTab,
    openPage,
    setSheet,
    toggleTheme,
    updateQty,
    dismissToast,
  } = useStore();

  const scrollRef = useRef<HTMLDivElement>(null);
  const prevCartCountRef = useRef(cartCount);
  const [showToTop, setShowToTop] = useState(false);
  const [pillBumpKey, setPillBumpKey] = useState(0);
  const [sessionCoachConsumed, setSessionCoachConsumed] = useState(false);
  const coachShownThisSessionRef = useRef(false);

  const shelfNeedCount = useMemo(
    () => shelf.reduce((sum, s) => sum + getShelfNeed(s[0]), 0),
    [shelf, getShelfNeed],
  );
  const shelfNeedsDot = shelfNeedCount === 0 && !hasCountedToday && shelf.length > 0;
  const visibleCoach = activeCoach === 'cat' && !sessionCoachConsumed ? 'cat' : null;

  useEffect(() => {
    if (visibleCoach === 'cat') {
      coachShownThisSessionRef.current = true;
      const timer = window.setTimeout(() => {
        setSessionCoachConsumed(true);
        dismissCoach('cat');
      }, 4000);
      return () => window.clearTimeout(timer);
    }
    if (coachShownThisSessionRef.current && !sessionCoachConsumed) {
      setSessionCoachConsumed(true);
    }
  }, [visibleCoach, sessionCoachConsumed, dismissCoach]);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setPillBumpKey((k) => k + 1);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  useEffect(() => {
    if (loadError) {
      triggerHaptic('error');
    }
  }, [loadError]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    setShowToTop(false);
  }, [tab, page]);

  // «Orqaga» — foydalanuvchi qaysi ekrandan kelgan bo'lsa, o'shanga (navigatsiya tarixi)
  const handleBack = useCallback(() => {
    openPage(null);
  }, [openPage]);

  useEffect(() => {
    const showNativeBack = Boolean(page && page !== 'success');
    return syncTelegramBackButton(showNativeBack, handleBack);
  }, [handleBack, page]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    setShowToTop(scrollRef.current.scrollTop > 180);
  };

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const todayDateLabel = useMemo(() => {
    const d = new Date();
    const uzMonths = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
    const ruMonths = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
    const list = lang === 'ru' ? ruMonths : uzMonths;
    return `${d.getDate()} ${list[d.getMonth()]}`;
  }, [lang]);

  const mobileNavItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'cat', label: t.navCatalog, icon: LayoutGrid },
    { id: 'cart', label: t.navCart, icon: ShoppingCart },
    { id: 'ord', label: t.navOrders, icon: ClipboardList },
    { id: 'shelf', label: t.navShelf, icon: BookmarkCheck },
  ];

  const desktopNavItems: {
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    pushedPage?: 'promo' | 'me';
  }[] = [
    ...mobileNavItems,
    { id: 'promo', label: t.navPromo, icon: Tag, pushedPage: 'promo' },
    { id: 'me', label: t.navProfile, icon: User, pushedPage: 'me' },
  ];

  const { discountPct, discountAmount, total: discountedTotal } = checkoutQuote;
  const showFloatingCartPill =
    !page && (tab === 'home' || tab === 'cat' || tab === 'shelf') && cartCount > 0;
  const cartIds = Object.keys(cart).map(Number);

  const nudgeLineText = discountNudge.nextTier
    ? t.discountNudgeLine(
        discountNudge.boxesNeeded,
        discountNudge.nextTier.pct,
        formatSom(discountNudge.estimatedNextSavings),
        formatSom(discountNudge.amountNeeded),
      )
    : t.discountNudgeMax(discountNudge.currentPct);

  const floatingCartTierText = discountNudge.nextTier
    ? lang === 'ru'
      ? `Ещё ${formatSom(discountNudge.amountNeeded)} — ${discountNudge.nextTier.pct}%`
      : `Yana ${formatSom(discountNudge.amountNeeded)} — ${discountNudge.nextTier.pct}%`
    : t.cartBarTierStatus(
        discountPct,
        null,
        formatSom(discountNudge.amountNeeded),
      );

  const themeToggleBtn = (
    <button
      type="button"
      aria-label={t.darkModeTitle}
      onClick={toggleTheme}
      className="w-11 h-11 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center flex-none transition-colors"
    >
      {darkMode ? (
        <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} />
      ) : (
        <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />
      )}
    </button>
  );

  const desktopOnlyThemeToggleBtn = (
    <button
      type="button"
      aria-label={t.darkModeTitle}
      onClick={toggleTheme}
      className="hidden md:flex w-11 h-11 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] items-center justify-center flex-none transition-colors"
    >
      {darkMode ? (
        <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} />
      ) : (
        <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />
      )}
    </button>
  );

  const headerBackBtn = (
    <button
      type="button"
      aria-label={t.backLabel}
      onClick={() => openPage(null)}
      className="w-11 h-11 -ml-1 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center flex-none transition-colors"
    >
      <ArrowLeft className="w-[18px] h-[18px]" strokeWidth={1.5} />
    </button>
  );

  const profileHeaderBtn = (
    <button
      type="button"
      aria-label={t.profileLabel}
      onClick={() => openPage('me')}
      className="relative w-11 h-11 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center flex-none md:hidden"
    >
      <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
    </button>
  );

  const refreshOrdersHeaderBtn = (
    <button
      type="button"
      aria-label={t.refreshBtnLabel}
      disabled={refreshingOrders}
      onClick={() => void refreshOrders()}
      className="w-11 h-11 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center flex-none transition-colors disabled:opacity-60"
    >
      <RefreshCw
        className={`w-[18px] h-[18px] ${refreshingOrders ? 'animate-spin' : ''}`}
        strokeWidth={1.5}
      />
    </button>
  );

  const renderTopBar = () => {
    if (page === 'notif') {
      return (
        <>
          {headerBackBtn}
          <h1 className="flex-1 text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">{t.notifTitle}</h1>
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }
    if (page === 'track') {
      return (
        <>
          {headerBackBtn}
          <div className="flex-1 min-w-0">
            <h1 className="text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">
              {t.orderNumberPrefix}{selectedOrderId || 2481}
            </h1>
            <small className="block text-xs text-[var(--text-secondary)] tabular-nums truncate">
              {t.driverRouteLabel}
            </small>
          </div>
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }
    if (page === 'orderDetail') {
      return (
        <>
          {headerBackBtn}
          <h1 className="flex-1 text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">
            {t.orderDetailTitle} #{selectedOrderId}
          </h1>
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }
    if (page === 'success') {
      return (
        <>
          <h1 className="flex-1 text-[17px] font-semibold leading-tight text-[var(--text-primary)]">{t.successTitle}</h1>
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }
    if (page === 'chat') {
      return (
        <>
          {headerBackBtn}
          <span className="w-9 h-9 rounded-full bg-[var(--anor-soft)] text-[var(--anor-text)] font-semibold text-sm flex items-center justify-center flex-none">
            {isRealMode() ? 'O' : 'M'}
          </span>
          <div className="flex-1 min-w-0">
            <h1 className="text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">
              {isRealMode() ? 'Operator' : shop?.operatorName || 'Madina'}
            </h1>
            <small className="block text-xs text-[var(--success)] truncate">
              {(isRealMode() ? (lang === 'ru' ? 'Напишите оператору' : 'Operatorga yozing') : t.operatorOnline(shop?.operatorName || 'Madina'))}
            </small>
          </div>
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }
    if (page === 'promo') {
      return (
        <>
          {headerBackBtn}
          <h1 className="flex-1 min-w-0 text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">
            {t.promoHeaderShort}
          </h1>
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }
    if (page === 'me') {
      return (
        <>
          {headerBackBtn}
          <h1 className="flex-1 min-w-0 text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">
            {t.profileTitle}
          </h1>
          {themeToggleBtn}
          <button
            type="button"
            aria-label={t.notifLabel}
            onClick={() => openPage('notif')}
            className="relative w-11 h-11 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center flex-none"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--anor)] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {unreadNotifCount}
              </span>
            )}
          </button>
        </>
      );
    }
    if (
      page === 'shop' ||
      page === 'fin' ||
      page === 'about' ||
      page === 'profit' ||
      page === 'report' ||
      page === 'favorites'
    ) {
      const titles = {
        shop: t.shopInfoTitle,
        fin: t.financeTitle,
        about: t.aboutTitle,
        profit: t.profitCalcTitle,
        report: t.monthlyReportTitle,
        favorites: t.favoritesTitle,
      };
      return (
        <>
          {headerBackBtn}
          <h1 className="flex-1 text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">{titles[page]}</h1>
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }

    if (tab === 'cat') {
      return (
        <>
          <div className="flex-1 min-w-0">
            <h1 className="text-[22px] font-semibold leading-tight text-[var(--text-primary)] truncate">
              {t.navCatalog}
            </h1>
            <small className="block text-[11px] text-[var(--text-muted)] truncate">
              {products.length} {t.productsInBoxMeta}
            </small>
          </div>
          {profileHeaderBtn}
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }

    if (tab === 'shelf') {
      return (
        <>
          <h1 className="flex-1 min-w-0 text-[22px] font-semibold leading-tight text-[var(--text-primary)] truncate">
            {t.shelfHeaderShort}
          </h1>
          {profileHeaderBtn}
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }

    if (tab === 'promo') {
      return (
        <>
          <h1 className="flex-1 min-w-0 text-[22px] font-semibold leading-tight text-[var(--text-primary)] truncate">
            {t.promoHeaderShort}
          </h1>
          {profileHeaderBtn}
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }

    if (tab === 'cart') {
      return (
        <>
          <div className="flex-1 min-w-0">
            <h1 className="text-[22px] font-semibold leading-tight text-[var(--text-primary)] truncate">
              {t.cartHeaderShort}
            </h1>
            {cartCount > 0 && (
              <small className="block text-[11px] text-[var(--text-muted)] tabular-nums">
                {cartCount} {t.boxUnit}
              </small>
            )}
          </div>
          {profileHeaderBtn}
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }

    if (tab === 'ord') {
      return (
        <>
          <h1 className="flex-1 min-w-0 text-[22px] font-semibold leading-tight text-[var(--text-primary)] truncate">
            {t.ordersHeaderShort}
          </h1>
          {refreshOrdersHeaderBtn}
          {profileHeaderBtn}
          {desktopOnlyThemeToggleBtn}
        </>
      );
    }

    if (tab === 'me') {
      return (
        <>
          <h1 className="flex-1 min-w-0 text-[22px] font-semibold leading-tight text-[var(--text-primary)] truncate">
            {t.profileTitle}
          </h1>
          {themeToggleBtn}
          <button
            type="button"
            aria-label={t.notifLabel}
            onClick={() => openPage('notif')}
            className="relative w-11 h-11 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center flex-none"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--anor)] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {unreadNotifCount}
              </span>
            )}
          </button>
        </>
      );
    }

    // Home top bar: logo + store name ONCE + Termiz · date + max 2 action buttons right
    return (
      <>
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <img
            src={LOGO}
            alt="Lal Anaar"
            className="w-9 h-9 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border-hairline)] object-contain p-1 flex-none"
          />
          <div className="min-w-0">
            <h1 className="text-[17px] font-semibold leading-tight text-[var(--text-primary)] truncate">
              {shop?.name || "«Baraka» do'koni"}
            </h1>
            <small className="block text-[11px] text-[var(--text-secondary)] truncate">
              Termiz · {todayDateLabel}
            </small>
          </div>
        </div>
        <button
          type="button"
          aria-label={t.notifLabel}
          onClick={() => openPage('notif')}
          className="relative w-11 h-11 rounded-full bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center flex-none"
        >
          <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
          {unreadNotifCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--anor)] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
              {unreadNotifCount}
            </span>
          )}
        </button>
        {profileHeaderBtn}
        {desktopOnlyThemeToggleBtn}
      </>
    );
  };

  const renderPageContent = () => {
    if (page === 'notif') return <NotifView />;
    if (page === 'track') return <TrackView />;
    if (page === 'orderDetail') return <OrderDetailView />;
    if (page === 'success') return <SuccessView />;
    if (page === 'chat') return <ChatView />;
    if (page === 'shop') return <ShopView />;
    if (page === 'fin') return <FinanceView />;
    if (page === 'about') return <AboutView />;
    if (page === 'profit') return <ProfitCalculatorView />;
    if (page === 'report') return <MonthlyReportView />;
    if (page === 'favorites') return <FavoritesView />;
    if (page === 'promo') return <PromoView />;
    if (page === 'me') return <ProfileView />;

    switch (tab) {
      case 'cat':
        return <CatalogView />;
      case 'shelf':
        return <ShelfView />;
      case 'promo':
        return <PromoView />;
      case 'cart':
        return <CartView />;
      case 'ord':
        return <OrdersView />;
      case 'me':
        return <ProfileView />;
      default:
        return <HomeView />;
    }
  };

  const pageTransitionProps =
    navDirection === 'forward'
      ? { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0 }, duration: 0.3 }
      : navDirection === 'back'
        ? { initial: { opacity: 0, x: -16 }, animate: { opacity: 1, x: 0 }, duration: 0.3 }
        : { initial: { opacity: 0 }, animate: { opacity: 1 }, duration: 0.18 };

  const toastToneClass =
    toast?.tone === 'warn'
      ? 'bg-[var(--warning)]'
      : toast?.tone === 'red'
        ? 'bg-[var(--error)]'
        : 'bg-[var(--snackbar-bg)]';

  const overlayBottomOffset = showFloatingCartPill
    ? 'bottom-[calc(140px+env(safe-area-inset-bottom))] md:bottom-20'
    : 'bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-4';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-[var(--bg-app)] md:p-4 flex justify-center overflow-x-hidden">
        <div className="relative w-full max-w-7xl h-[100dvh] md:h-[calc(100dvh-2rem)] bg-[var(--bg-app)] md:rounded-[20px] md:border md:border-[var(--border-hairline)] flex overflow-hidden">
          {/* Desktop Left Navigation Rail */}
          <aside className="hidden md:flex flex-col w-60 flex-none bg-[var(--bg-card)] border-r border-[var(--border-hairline)] p-4 justify-between">
            <div>
              <div className="flex items-center gap-3 px-2 pb-4 mb-3 border-b border-[var(--border-hairline)]">
                <img
                  src={LOGO}
                  alt="Lal Anaar"
                  className="w-10 h-10 rounded-[12px] bg-[var(--bg-raised)] border border-[var(--border-hairline)] p-1 object-contain"
                />
                <div className="min-w-0">
                  <div className="font-semibold text-base text-[var(--anor-text)] leading-tight">
                    {t.appName}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    {shop?.name || "«Baraka» do'koni"} · Termiz
                  </div>
                </div>
              </div>

              <nav className="space-y-1">
                {desktopNavItems.map(({ id, label, icon: Icon, pushedPage }) => {
                  const active = pushedPage ? page === pushedPage : tab === id && !page;
                  const badge = id === 'cart' ? cartCount : id === 'shelf' ? shelfNeedCount : 0;
                  const showDot = id === 'shelf' && shelfNeedsDot;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (pushedPage) {
                          openPage(pushedPage);
                        } else {
                          goTab(id, null, { reset: true });
                        }
                      }}
                      className={`w-full flex items-center gap-3 px-3 min-h-[44px] rounded-full text-sm transition-colors duration-150 ${
                        active
                          ? 'bg-[var(--anor-soft)] text-[var(--anor-text)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] font-medium'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px] flex-none" strokeWidth={1.5} />
                      <span className="flex-1 text-left truncate">{label}</span>
                      {badge > 0 ? (
                        <span className="min-w-[20px] h-5 px-2 rounded-full bg-[var(--anor)] text-white text-xs font-semibold flex items-center justify-center tabular-nums">
                          {badge}
                        </span>
                      ) : showDot ? (
                        <span className="w-2 h-2 rounded-full bg-[var(--anor)] flex-none" />
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="rounded-[14px] p-4 bg-[var(--bg-raised)] border border-[var(--border-hairline)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--anor-text)]">
                <Droplet className="w-[18px] h-[18px]" strokeWidth={1.5} />
                <span>{session?.tierName || 'Kumush'}</span>
              </div>
              <div className="num-tall text-[24px] mt-1 text-[var(--text-primary)] whitespace-nowrap">
                {formatSom(monthTotal)}
              </div>
              <div className="text-xs text-[var(--text-muted)]">{t.monthPurchaseLabel}</div>
            </div>
          </aside>

          {/* Center Main Column */}
          <div className="relative flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Offline or Load Error Banner (light red + Retry) */}
            {(!isOnline || loadError) && (
              <div
                role="status"
                className="bg-[var(--error-soft)] text-[var(--error)] border-b border-[var(--border-hairline)] px-4 py-2 text-xs font-medium flex items-center justify-between gap-2 flex-none z-30"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <WifiOff className="w-[18px] h-[18px] flex-none" strokeWidth={1.5} />
                  <span className="leading-snug truncate">
                    {loadError ? t.loadErrorTitle : t.offlineBanner}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void retryLoad()}
                  className="min-h-[44px] px-3.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--error)] text-xs font-semibold whitespace-nowrap flex-none"
                >
                  {t.retryBtn}
                </button>
              </div>
            )}

            {/* Calm Neutral V4 Header */}
            <header className="h-14 px-4 bg-[var(--bg-app)] border-b border-[var(--border-hairline)] flex items-center gap-2 flex-none z-20">
              {renderTopBar()}
            </header>

            {/* Scrollable Content */}
            <main
              ref={scrollRef}
              onScroll={handleScroll}
              className={`flex-1 overflow-y-auto overflow-x-hidden no-scrollbar px-4 md:px-6 ${
                !page && tab === 'cat' ? 'pt-0' : 'pt-4'
              } ${
                showFloatingCartPill
                  ? 'pb-[calc(176px+env(safe-area-inset-bottom))] md:pb-24 xl:pb-8'
                  : tab === 'cart'
                    ? 'pb-[calc(60px+env(safe-area-inset-bottom))] md:pb-6'
                    : 'pb-[calc(92px+env(safe-area-inset-bottom))] md:pb-8'
              }`}
            >
              <motion.div
                key={`${tab}-${page || 'root'}`}
                initial={pageTransitionProps.initial}
                animate={pageTransitionProps.animate}
                transition={{
                  duration: pageTransitionProps.duration,
                  ease: [0.05, 0.7, 0.1, 1],
                }}
              >
                <React.Suspense fallback={<div className="p-4"><ListRowsSkeleton count={4} /></div>}>
                  {renderPageContent()}
                </React.Suspense>
              </motion.div>
            </main>

            {/* Floating Scroll-to-Top Button (hidden on Cart page) */}
            {tab !== 'cart' && (
              <button
                type="button"
                aria-label={t.scrollToTop}
                onClick={scrollToTop}
                className={`absolute right-3 ${
                  showFloatingCartPill
                    ? 'bottom-[calc(146px+env(safe-area-inset-bottom))] md:bottom-24 xl:bottom-6'
                    : 'bottom-[calc(80px+env(safe-area-inset-bottom))] md:bottom-6'
                } w-11 h-11 rounded-full bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-primary)] flex items-center justify-center z-20 transition-opacity duration-150 ${
                  showToTop
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                <ArrowUp className="w-[18px] h-[18px]" strokeWidth={1.5} />
              </button>
            )}

            {/* Floating Green Purchase Path Cart Bar (mobile/tablet on Home/Catalog/Shelf) */}
            <AnimatePresence>
              {showFloatingCartPill && (
                <motion.div
                  key="floatingCartPill"
                  initial={{ y: 24, opacity: 0, scale: 0.97 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 24, opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                  className="xl:hidden absolute left-4 right-4 bottom-[calc(74px+env(safe-area-inset-bottom))] md:bottom-4 z-20 flex justify-center pointer-events-none"
                >
                  <motion.button
                    key={pillBumpKey}
                    type="button"
                    initial={pillBumpKey > 0 ? { scale: 1 } : false}
                    animate={pillBumpKey > 0 ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                    transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                    onClick={() => goTab('cart')}
                    className="relative overflow-hidden pointer-events-auto w-full max-w-md min-h-[56px] px-3.5 py-2 rounded-[16px] buy-green-btn shadow-lg text-white flex items-center gap-3 transition-transform duration-150 active:scale-[0.97]"
                  >
                    <span className="relative z-10 min-w-[28px] h-7 px-2 rounded-full bg-white text-[#15803D] text-xs font-semibold flex items-center justify-center tabular-nums flex-none">
                      {cartCount}
                    </span>

                    <div className="relative z-10 flex-1 min-w-0 text-left">
                      <div className="num-tall text-[21px] text-white whitespace-nowrap truncate">
                        <TweenSom value={discountedTotal} />
                      </div>
                      <div className="text-[11px] text-white/90 leading-tight truncate tabular-nums">
                        {floatingCartTierText}
                      </div>
                    </div>

                    <span className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-white/15 text-[13px] font-semibold text-white whitespace-nowrap flex-none">
                      <span>{t.cartLabel}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </span>
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Calm Operator Chat Card above bottom nav / floating cart bar (swipeable to dismiss) */}
            <AnimatePresence>
              {operatorBanner && page !== 'chat' && !undoSnackbar && (
                <motion.div
                  key={operatorBanner.id}
                  role="status"
                  aria-live="polite"
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 14, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                  className={`absolute left-3 right-3 ${overlayBottomOffset} z-25 flex justify-center pointer-events-none`}
                >
                  <motion.div
                    drag="x"
                    dragConstraints={{ left: -120, right: 120 }}
                    dragElastic={0.35}
                    onDragEnd={(_, info) => {
                      if (Math.abs(info.offset.x) > 55) {
                        dismissOperatorBanner();
                      }
                    }}
                    className="pointer-events-auto w-full max-w-md v4-card rounded-[16px] p-3 flex items-center gap-3 touch-pan-y cursor-grab active:cursor-grabbing"
                  >
                    <span className="w-9 h-9 rounded-full bg-[var(--anor-soft)] text-[var(--anor-text)] font-semibold text-sm flex items-center justify-center flex-none">
                      {operatorBanner.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {operatorBanner.name}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {operatorBanner.message}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        dismissOperatorBanner();
                        openPage('chat');
                      }}
                      className="min-h-[44px] px-3.5 rounded-full bg-[var(--anor-soft)] text-[var(--anor-text)] text-xs font-semibold whitespace-nowrap flex-none"
                    >
                      {t.openChatLabel}
                    </button>
                    <button
                      type="button"
                      aria-label={t.closeLabel}
                      onClick={dismissOperatorBanner}
                      className="w-11 h-11 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center flex-none"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Dark Undo Snackbar (1 at a time, 4s) */}
            <AnimatePresence>
              {undoSnackbar && (
                <motion.div
                  key={undoSnackbar.id}
                  role="status"
                  aria-live="polite"
                  initial={{ y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 16, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                  className={`absolute left-3 right-3 ${overlayBottomOffset} z-35 flex justify-center pointer-events-none`}
                >
                  <div className="pointer-events-auto w-full max-w-md rounded-full bg-[var(--snackbar-bg)] text-[var(--snackbar-text)] px-4 py-2 min-h-[52px] flex items-center gap-3">
                    <Check className="w-[18px] h-[18px] text-[var(--snackbar-text)] flex-none" strokeWidth={1.75} />
                    <span className="flex-1 text-xs sm:text-sm font-medium truncate">
                      {undoSnackbar.message}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        undoSnackbar.onUndo();
                        dismissUndoSnackbar();
                      }}
                      className="min-h-[44px] px-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold whitespace-nowrap flex-none"
                    >
                      {undoSnackbar.undoLabel || t.undoLabel}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mobile 5-Tab Bottom Navigation */}
            <nav className="md:hidden absolute left-0 right-0 bottom-0 min-h-[60px] bg-[var(--bg-card)] border-t border-[var(--border-hairline)] grid grid-cols-5 z-30 pb-[env(safe-area-inset-bottom)]">
              {mobileNavItems.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                const badge = id === 'cart' ? cartCount : id === 'shelf' ? shelfNeedCount : 0;
                const showDot = id === 'shelf' && shelfNeedsDot;
                if (id === 'cart') {
                  // Centre cart: bigger, raised, black circle on the white bar
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-label={label}
                      onClick={() => goTab(id, null, { reset: true })}
                      className="relative min-h-[56px] flex flex-col items-center justify-end gap-1 px-1 pb-1.5 text-[12px] font-bold text-[var(--text-primary)]"
                    >
                      <span
                        className={`absolute -top-5 left-1/2 -translate-x-1/2 w-[58px] h-[58px] rounded-full flex items-center justify-center border-4 border-[var(--bg-card)] shadow-[0_6px_16px_rgba(0,0,0,0.22)] transition-transform duration-150 active:scale-95 ${
                          active ? 'bg-[#171717] text-white ring-2 ring-[var(--anor)] dark:bg-white dark:text-[#171717]' : 'bg-[#171717] text-white dark:bg-white dark:text-[#171717]'
                        }`}
                      >
                        <Icon className="w-[26px] h-[26px]" strokeWidth={2.1} />
                        {badge > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-[var(--anor)] text-white text-[11px] font-bold flex items-center justify-center border-2 border-[var(--bg-card)] tabular-nums">
                            {badge}
                          </span>
                        )}
                      </span>
                      <span className={`leading-none ${active ? 'text-[var(--anor-text)]' : ''}`}>{label}</span>
                    </button>
                  );
                }
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => goTab(id, null, { reset: true })}
                    className={`relative min-h-[56px] flex flex-col items-center justify-center gap-1 px-1 text-[12px] transition-colors duration-150 ${
                      active
                        ? 'text-[var(--anor-text)] font-bold'
                        : 'text-[var(--text-primary)] opacity-80 font-semibold'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-0 w-8 h-[2.5px] rounded-b bg-[var(--anor)]" />
                    )}
                    <Icon className="w-[26px] h-[26px] flex-none" strokeWidth={2} />
                    <span className="truncate max-w-full leading-none">{label}</span>
                    {badge > 0 ? (
                      <span className="absolute top-1 left-[calc(50%+6px)] min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--anor)] text-white text-[11px] font-semibold flex items-center justify-center border-2 border-[var(--bg-card)] tabular-nums">
                        {badge}
                      </span>
                    ) : showDot ? (
                      <span className="absolute top-1.5 left-[calc(50%+10px)] w-2.5 h-2.5 rounded-full bg-[var(--anor)] border-2 border-[var(--bg-card)]" />
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {/* Fallback Toast (offline sync only) */}
            <AnimatePresence>
              {toast && (
                <motion.button
                  key={toast.id}
                  role="status"
                  aria-live="polite"
                  type="button"
                  initial={{ y: -12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  onClick={() => {
                    dismissToast();
                    if (toast.actionTab) {
                      goTab(toast.actionTab, toast.actionPage || null);
                    } else if (toast.actionPage) {
                      openPage(toast.actionPage);
                    }
                  }}
                  className={`absolute left-3 right-3 top-16 z-40 flex items-center gap-3 px-4 py-3 rounded-[16px] text-white text-left ${toastToneClass}`}
                >
                  <span className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center flex-none">
                    <ToastIcon icon={toast.icon} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <strong className="block text-sm font-semibold leading-tight truncate">
                      {toast.title}
                    </strong>
                    <span className="block text-xs opacity-90 truncate">{toast.text}</span>
                  </div>
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* Desktop Right Live Cart Summary Rail */}
          {!page && (tab === 'home' || tab === 'cat' || tab === 'shelf') && (
            <aside className="hidden xl:flex flex-col w-80 flex-none bg-[var(--bg-card)] border-l border-[var(--border-hairline)] p-4 justify-between">
              <div className="min-h-0 flex-1 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-hairline)]">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {t.currentCart}
                  </h2>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--anor-soft)] text-[var(--anor-text)] text-xs font-semibold tabular-nums">
                    {cartCount} {t.boxUnit}
                  </span>
                </div>

                {cartIds.length === 0 ? (
                  <div className="my-auto text-center py-8 text-[var(--text-muted)] text-sm">
                    {t.addProductsHint}
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-1">
                    {cartIds.map((id) => {
                      const p = productsById[id];
                      if (!p) return null;
                      const q = cart[id];
                      const unitBox = getPromoBoxPrice(p);
                      const hasPromo = Boolean(p.promoPct && p.promoPct > 0);
                      return (
                        <div
                          key={id}
                          className="p-3 rounded-[14px] bg-[var(--bg-raised)] border border-[var(--border-hairline)] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                                {getProductName(p, lang)} {p.vol}
                              </div>
                              <div className="text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap flex items-center gap-1.5">
                                <span>
                                  {formatSom(unitBox)}/{t.boxUnit}
                                </span>
                                {hasPromo && (
                                  <span className="line-through opacity-75">
                                    {formatSom(p.box)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-label={t.removeFromCart}
                              onClick={() => updateQty(id, -q)}
                              className="w-11 h-11 -mr-1 -mt-1 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--error)] flex-none"
                            >
                              <Trash2 className="w-[18px] h-[18px]" strokeWidth={1.5} />
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center h-11 rounded-full bg-[var(--bg-card)] border border-[var(--border-strong)]">
                              <button
                                type="button"
                                aria-label={t.removeFromCart}
                                onClick={() => updateQty(id, -1)}
                                className="w-11 h-11 rounded-l-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                              >
                                <Minus className="w-4 h-4" strokeWidth={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSheet({ type: 'quickQty', id })}
                                className="min-w-[30px] h-11 px-1 text-center text-sm font-semibold text-[var(--text-primary)] tabular-nums"
                              >
                                <RollingNumber value={q} />
                              </button>
                              <button
                                type="button"
                                aria-label={t.addToCart}
                                onClick={() => updateQty(id, 1)}
                                className="w-11 h-11 rounded-r-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                              >
                                <Plus className="w-4 h-4" strokeWidth={1.5} />
                              </button>
                            </div>
                            <strong className="text-sm font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                              {formatSom(unitBox * q)}
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-3 mt-3 border-t border-[var(--border-hairline)] space-y-2.5">
                {cartCount > 0 && (
                  <div className="p-3 rounded-[14px] bg-[var(--bg-raised)] border border-[var(--border-hairline)] space-y-2">
                    <div className="text-xs font-medium text-[var(--text-primary)] break-words">
                      {nudgeLineText}
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-200 ease-out ${
                          discountNudge.nextTier ? 'bg-[var(--anor)]' : 'bg-[var(--success)]'
                        }`}
                        style={{ width: `${discountNudge.progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>{t.discountLine(discountPct)}</span>
                  <span className="font-semibold text-[var(--success)] tabular-nums whitespace-nowrap">
                    −{formatSom(discountAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.totalToPayShort}
                  </span>
                  <strong className="num-tall text-[24px] text-[var(--text-primary)] whitespace-nowrap">
                    <TweenSom value={discountedTotal} />
                  </strong>
                </div>
                <PillButton
                  level={cartCount > 0 ? 'buy' : 'outline'}
                  size="lg"
                  fullWidth
                  onClick={() => goTab(cartCount > 0 ? 'cart' : 'cat')}
                >
                  <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={1.5} />
                  <span>{cartCount > 0 ? t.goToCartBtn : t.chooseProductsBtn}</span>
                </PillButton>
              </div>
            </aside>
          )}
        </div>

        {/* Bottom Sheets, Modals & 1-Time Screen Coach Mark (Catalog only, max 1 per session) */}
        <SheetsAndModals />
        <CoachMarkSpotlight
          coachKey={visibleCoach}
          title={visibleCoach ? t.coachTips[visibleCoach].title : ''}
          desc={visibleCoach ? t.coachTips[visibleCoach].desc : ''}
          doneLabel={t.coachDoneBtn}
          onDismiss={() => {
            setSessionCoachConsumed(true);
            dismissCoach('cat');
          }}
        />
      </div>
    </MotionConfig>
  );
};

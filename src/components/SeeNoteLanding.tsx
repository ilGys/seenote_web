"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getPlanById, PLANS, type PlanId } from "@/lib/plans";
import styles from "./SeeNoteLanding.module.css";

function ArrowUpRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4.5 11.5L11.5 4.5M11.5 4.5H5.5M11.5 4.5V10.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 2.75V10.5M8 10.5L4.75 7.25M8 10.5L11.25 7.25M3 13.25H13"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={styles.checkIcon}
    >
      <path
        d="M3.5 8.5L6.5 11.5L12.5 4.75"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5.5 2.5H2.5V5.5M10.5 2.5H13.5V5.5M13.5 10.5V13.5H10.5M2.5 10.5V13.5H5.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2.75"
        y="2.75"
        width="18.5"
        height="18.5"
        rx="5.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="12"
        r="4.25"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="17.25" cy="6.75" r="1.15" fill="currentColor" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="8"
        r="3.8"
        stroke="#50638A"
        strokeWidth="1.9"
      />
      <path
        d="M5 19.5C5 16.4 8.1 14.5 12 14.5C15.9 14.5 19 16.4 19 19.5"
        stroke="#50638A"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function SeeNoteLandingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, generations, refreshGenerations, signOut } =
    useAuth();

  const initialPlan = getPlanById(searchParams.get("plan"))?.id ?? "starter";
  const initialCheckoutSuccess = searchParams.get("checkout") === "success";

  const [selectedPlan, setSelectedPlan] = useState<PlanId>(initialPlan);
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkoutLoadingId, setCheckoutLoadingId] = useState<PlanId | null>(
    null
  );
  const [toast, setToast] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(() => {
    if (!initialCheckoutSuccess) return null;
    const matchedPlan = getPlanById(searchParams.get("plan"));
    const creditsText = matchedPlan
      ? `+${matchedPlan.credits} videos`
      : "Your video pack";
    return {
      type: "success",
      message: `Payment successful! ${creditsText} will appear in your account.`,
    };
  });

  const menuContainerRef = useRef<HTMLDivElement>(null);

  // Refresh generations once and clean URL after returning from Polar checkout
  useEffect(() => {
    if (searchParams.get("checkout") === "success") {
      refreshGenerations();
      router.replace("/", { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Close account menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleDownloadClick = () => {
    if (!user) {
      router.push("/auth?next=download");
      return;
    }
    setToast({
      type: "info",
      message: "Preparing SeeNote Desktop download...",
    });
  };

  const handleGetPackClick = async (planId: PlanId) => {
    if (!user) {
      router.push(`/auth?next=plans&plan=${planId}`);
      return;
    }

    if (checkoutLoadingId) return;
    setCheckoutLoadingId(planId);
    setToast(null);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/polar/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ planId }),
      });

      const data = (await res.json()) as {
        checkoutUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || "Unable to start checkout");
      }

      window.location.assign(data.checkoutUrl);
    } catch (error) {
      setToast({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to start Polar checkout",
      });
      setCheckoutLoadingId(null);
    }
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
  };

  const handleUpgradeFromMenu = () => {
    setMenuOpen(false);
    scrollToSection("plans");
  };

  return (
    <div className={styles.page}>
      {/* Animated atmospheric sky-blue background */}
      <div className={styles.backgroundLayer} aria-hidden="true">
        <div className={`${styles.auraBlob} ${styles.auraOne}`} />
        <div className={`${styles.auraBlob} ${styles.auraTwo}`} />
        <div className={`${styles.auraBlob} ${styles.auraThree}`} />
        <div className={styles.halftoneOverlay} />
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`${styles.toast} ${
            toast.type === "error"
              ? styles.toastError
              : toast.type === "success"
                ? styles.toastSuccess
                : styles.toastInfo
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className={styles.toastClose}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {/* Top Navigation */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.headerLeft}>
            <a href="#top" className={styles.brand}>
              <Image
                src="/seenote.icon.webp"
                alt="SeeNote logo"
                width={28}
                height={28}
                unoptimized
                className={styles.brandIcon}
              />
              <span className={styles.brandName}>SeeNote</span>
            </a>

            <nav className={styles.nav} aria-label="Main navigation">
              <button
                type="button"
                className={styles.navLink}
                onClick={() => scrollToSection("about")}
              >
                About
              </button>
              <button
                type="button"
                className={styles.navLink}
                onClick={() => scrollToSection("plans")}
              >
                Pricing
              </button>
            </nav>
          </div>

          <div className={styles.headerActions}>
            {!authLoading && !user && (
              <Link href="/auth" className={styles.btnOutline}>
                <span>Sign up</span>
                <ArrowUpRightIcon />
              </Link>
            )}

            <button
              type="button"
              onClick={handleDownloadClick}
              className={styles.btnSolid}
            >
              <span>Download</span>
              <DownloadIcon />
            </button>

            {user && (
              <div className={styles.accountWrap} ref={menuContainerRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className={styles.avatarBtn}
                  aria-label="Account menu"
                  aria-expanded={menuOpen}
                >
                  <PersonIcon />
                </button>

                {menuOpen && (
                  <div className={styles.accountMenu} role="menu">
                    <div className={styles.accountHeader}>
                      <div className={styles.accountEmail}>
                        {user.email || "Signed in"}
                      </div>
                      <div className={styles.accountCredits}>
                        {generations ?? 0} videos left
                      </div>
                      <button
                        type="button"
                        onClick={handleUpgradeFromMenu}
                        className={styles.upgradeBtn}
                      >
                        Upgrade
                      </button>
                    </div>

                    <div className={styles.accountDivider} />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className={styles.signOutBtn}
                    >
                      <LogoutIcon />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main id="top" className={styles.main}>
        {/* Hero Section */}
        <section className={styles.hero}>
          <a href="#plans" className={styles.availabilityPill}>
            <span className={styles.pulsingDotWrapper} aria-hidden="true">
              <span className={styles.pulsingDotRing} />
              <span className={styles.pulsingDot} />
            </span>
            <span>SeeNote is now available</span>
            <ArrowRightIcon />
          </a>

          <h1 className={styles.heroTitle}>
            The platform for studying with visuals
          </h1>

          <div className={styles.heroButtons}>
            <button
              type="button"
              onClick={handleDownloadClick}
              className={styles.btnSolidLarge}
            >
              <span>Download</span>
              <DownloadIcon />
            </button>
            {!user && (
              <Link href="/auth" className={styles.btnOutlineLarge}>
                <span>Sign up</span>
                <ArrowUpRightIcon />
              </Link>
            )}
          </div>

          {/* 16:9 Dark Rounded Preview Placeholder */}
          <div
            className={styles.previewFrame}
            role="region"
            aria-label="SeeNote application preview"
          >
            <div className={styles.previewSidebar}>
              <div className={styles.windowDots} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
            <div className={styles.previewCanvas}>
              <button
                type="button"
                className={styles.fullscreenBtn}
                aria-label="Expand preview"
              >
                <FullscreenIcon />
              </button>
            </div>
          </div>
        </section>

        {/* Plans Section */}
        <section id="plans" className={styles.plansSection}>
          <h2 className={styles.plansHeading}>Plans</h2>

          {/* Plan Selector */}
          <div
            className={styles.planSelector}
            role="tablist"
            aria-label="Choose a plan to highlight"
          >
            {PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`${styles.planTab} ${
                    isSelected ? styles.planTabActive : ""
                  }`}
                  onClick={() => setSelectedPlan(plan.id)}
                >
                  {plan.tabLabel}
                </button>
              );
            })}
          </div>

          {/* Three Plan Cards */}
          <div className={styles.plansGrid}>
            {PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              const isBuying = checkoutLoadingId === plan.id;
              return (
                <article
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`${styles.planCard} ${
                    isSelected ? styles.planCardActive : styles.planCardMuted
                  }`}
                >
                  <div className={styles.planTop}>
                    <span
                      className={`${styles.planBadge} ${
                        isSelected ? styles.planBadgeActive : ""
                      }`}
                    >
                      {plan.badge}
                    </span>

                    <h3 className={styles.planTitle}>{plan.title}</h3>

                    <div className={styles.planPriceRow}>
                      <span className={styles.planPrice}>{plan.price}</span>
                      <span className={styles.planPeriod}>{plan.period}</span>
                    </div>

                    <p className={styles.planSubtitle}>{plan.subtitle}</p>
                  </div>

                  <div className={styles.planDivider} />

                  <ul className={styles.planFeatures}>
                    {plan.features.map((feature) => (
                      <li key={feature} className={styles.planFeatureItem}>
                        <CheckIcon />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={checkoutLoadingId !== null}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlan(plan.id);
                      handleGetPackClick(plan.id);
                    }}
                    className={`${styles.planCta} ${
                      isSelected ? styles.planCtaActive : ""
                    }`}
                  >
                    {isBuying ? "Redirecting..." : "Get Pack"}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* Bottom About & Footer Section */}
      <footer id="about" className={styles.aboutFooter}>
        <div className={styles.wordmarkWrapper}>
          <div className={styles.giantWordmark} aria-label="SeeNote">
            SeeNote
          </div>
        </div>

        <div className={styles.footerBar}>
          <div className={styles.footerInner}>
            <div className={styles.footerLeft}>
              <a href="#top" className={styles.footerBrand}>
                <Image
                  src="/seenote.icon.webp"
                  alt="SeeNote logo"
                  width={26}
                  height={26}
                  unoptimized
                  className={styles.brandIcon}
                />
                <span className={styles.footerBrandName}>SeeNote</span>
              </a>

              <div className={styles.footerLinks}>
                <a href="#privacy" className={styles.footerLink}>
                  Privacy
                </a>
                <a href="#terms" className={styles.footerLink}>
                  Terms
                </a>
              </div>
            </div>

            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
              aria-label="SeeNote on Instagram"
            >
              <InstagramIcon />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function SeeNoteLanding() {
  return (
    <Suspense fallback={<div className={styles.page} />}>
      <SeeNoteLandingContent />
    </Suspense>
  );
}

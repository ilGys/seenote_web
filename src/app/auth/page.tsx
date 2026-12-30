"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FirebaseError } from "firebase/app";
import {
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import styles from "./AuthPage.module.css";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function EyeIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function mapFirebaseError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-email":
        return "Invalid email address";
      case "auth/user-disabled":
        return "This account has been disabled";
      case "auth/user-not-found":
        return "No account found with this email";
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return "Wrong email or password";
      case "auth/email-already-in-use":
        return "An account already exists with this email";
      case "auth/weak-password":
        return "Password is too weak (min 6 characters)";
      case "auth/too-many-requests":
        return "Too many attempts. Please try again later";
      case "auth/network-request-failed":
        return "Network error. Check your connection";
      case "auth/popup-closed-by-user":
      case "auth/cancelled-popup-request":
        return "Sign-in popup was closed";
      default:
        return error.message || "Authentication failed";
    }
  }
  return error instanceof Error ? error.message : "Authentication failed";
}

function AuthCardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);
  const [obscure, setObscure] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordInputRef = useRef<HTMLInputElement>(null);

  const nextParam = searchParams.get("next");
  const planParam = searchParams.get("plan");

  const getRedirectTarget = () => {
    if (nextParam === "plans") {
      return planParam ? `/?plan=${encodeURIComponent(planParam)}#plans` : "/#plans";
    }
    if (nextParam === "download") {
      return "/?download=1";
    }
    return "/";
  };

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(getRedirectTarget());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const handleGoogle = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await signInWithGoogle();
      router.replace(getRedirectTarget());
    } catch (err) {
      if (
        err instanceof FirebaseError &&
        err.code === "auth/popup-closed-by-user"
      ) {
        setSubmitting(false);
        return;
      }
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }

    if (!showPassword) {
      setShowPassword(true);
      setError(null);
      setTimeout(() => passwordInputRef.current?.focus(), 20);
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (isSignUp) {
        await signUpWithEmail(trimmedEmail, password);
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
      router.replace(getRedirectTarget());
    } catch (err) {
      if (err instanceof FirebaseError) {
        if (isSignUp && err.code === "auth/email-already-in-use") {
          setIsSignUp(false);
          setError("Account already exists. Please sign in.");
          setSubmitting(false);
          return;
        }
        if (!isSignUp && err.code === "auth/user-not-found") {
          setIsSignUp(true);
          try {
            await signUpWithEmail(trimmedEmail, password);
            router.replace(getRedirectTarget());
            return;
          } catch (err2) {
            setError(mapFirebaseError(err2));
            setSubmitting(false);
            return;
          }
        }
      }
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.topBack}>
        <Link href="/" className={styles.backLink}>
          ← Back to SeeNote
        </Link>
      </div>

      <div className={styles.card}>
        <div className={styles.logoWrap}>
          <Image
            src="/seenote.icon.webp"
            alt="SeeNote"
            width={44}
            height={44}
            unoptimized
            className={styles.logo}
          />
        </div>

        <h1 className={styles.title}>Continue to SeeNote</h1>

        <button
          type="button"
          className={styles.googleBtn}
          onClick={handleGoogle}
          disabled={submitting}
        >
          <GoogleIcon />
          <span>Google</span>
        </button>

        <div className={styles.dividerRow}>
          <span className={styles.dividerLine} />
          <span className={styles.dividerText}>or</span>
          <span className={styles.dividerLine} />
        </div>

        <form onSubmit={handleEmailSubmit} className={styles.form} noValidate>
          <label htmlFor="seenote-email" className={styles.label}>
            Email address
          </label>
          <input
            id="seenote-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            className={styles.input}
          />

          {showPassword && (
            <>
              <label
                htmlFor="seenote-password"
                className={`${styles.label} ${styles.passwordLabel}`}
              >
                Password
              </label>
              <div className={styles.passwordWrap}>
                <input
                  ref={passwordInputRef}
                  id="seenote-password"
                  type={obscure ? "password" : "text"}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  placeholder={
                    isSignUp
                      ? "Create a password (min 6)"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  className={`${styles.input} ${styles.passwordInput}`}
                />
                <button
                  type="button"
                  onClick={() => setObscure((prev) => !prev)}
                  className={styles.eyeBtn}
                  aria-label={obscure ? "Show password" : "Hide password"}
                >
                  <EyeIcon visible={!obscure} />
                </button>
              </div>

              <button
                type="button"
                disabled={submitting}
                className={styles.toggleModeBtn}
                onClick={() => {
                  setIsSignUp((prev) => !prev);
                  setError(null);
                }}
              >
                {isSignUp
                  ? "Already have an account? Sign in"
                  : "Don't have an account? Sign up"}
              </button>
            </>
          )}

          {error && <div className={styles.errorBox}>{error}</div>}

          <button
            type="submit"
            disabled={submitting}
            className={styles.continueBtn}
          >
            {submitting ? (
              <span className={styles.spinner} aria-label="Loading" />
            ) : (
              <>
                <span>
                  {showPassword
                    ? isSignUp
                      ? "Create account"
                      : "Sign in"
                    : "Continue"}
                </span>
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </form>

        <p className={styles.termsText}>
          By signing up, you agree to our{" "}
          <Link href="/#about" className={styles.termsLink}>
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/#about" className={styles.termsLink}>
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className={styles.page} />}>
      <AuthCardContent />
    </Suspense>
  );
}

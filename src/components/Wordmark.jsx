"use client";
import { Link } from "../lib/navigation";

export function Wordmark({ className = "" }) {
  return (
    <Link to="/" className={`wordmark ${className}`} aria-label="Reality Check home">
      <span className="wordmark__tick" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="square" /></svg>
      </span>
      <span>Reality<i>Check</i></span>
    </Link>
  );
}

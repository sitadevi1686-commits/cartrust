"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const LINKS = [
  ["/admin", "Overview"],
  ["/admin/listings", "Listings"],
  ["/admin/batch", "Batch check"],
  ["/admin/review", "Review queue"],
  ["/admin/rules", "Rules lab"],
  ["/admin/model", "Model card"],
  ["/admin/dealers", "Dealer outreach"],
];

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  };
  return (
    <nav className="adm-nav" aria-label="Admin">
      <Link href="/" className="adm-nav__brand">Reality Check <small>Admin</small></Link>
      <ul>
        {LINKS.map(([href, label]) => (
          <li key={href}>
            <Link href={href} aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>{label}</Link>
          </li>
        ))}
      </ul>
      <button type="button" className="adm-nav__out" onClick={logout}>Sign out</button>
    </nav>
  );
}

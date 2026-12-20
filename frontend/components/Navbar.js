"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/Button";
import Icon from "@/components/Icons";
import { useAuth } from "@/hooks/useAuth";

const publicLinks = [
  { href: "/models", label: "Models" },
  { href: "/performance", label: "Performance" },
];
const userLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/workspace", label: "Identify" },
  { href: "/history", label: "History" },
  { href: "/metrics", label: "Metrics" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false); // mobile menu

  let links = publicLinks;
  if (user) links = [...userLinks, ...publicLinks];
  if (user?.role === "admin") links = [...links, { href: "/admin", label: "Admin" }];

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-brand-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-700 text-white"><Icon name="pill" className="h-4 w-4" /></span>
          MedDetect
        </Link>

        <nav className="ml-4 hidden flex-1 items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition
                ${pathname === l.href ? "bg-brand-100 text-brand-800" : "text-muted hover:bg-brand-50 hover:text-brand-800"}`}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <span className="text-sm font-medium text-ink">{user.full_name}</span>
              <Button variant="secondary" size="sm" onClick={handleLogout}><Icon name="logout" className="h-4 w-4" />Log out</Button>
            </>
          ) : (
            <>
              <Button href="/login" variant="ghost" size="sm">Log in</Button>
              <Button href="/register" size="sm">Sign up</Button>
            </>
          )}
        </div>

        <button className="ml-auto rounded-lg p-2 text-brand-800 hover:bg-brand-100 lg:hidden" onClick={() => setOpen(!open)}
          aria-label="Toggle menu" aria-expanded={open}>
          <Icon name={open ? "x" : "menu"} />
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-white px-4 pb-4 lg:hidden">
          <nav className="flex flex-col py-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-2.5 font-medium ${pathname === l.href ? "bg-brand-100 text-brand-800" : "text-muted"}`}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex gap-2 pt-2">
            {user ? (
              <Button variant="secondary" className="w-full" onClick={handleLogout}>Log out ({user.username})</Button>
            ) : (
              <>
                <Button href="/login" variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Log in</Button>
                <Button href="/register" className="flex-1" onClick={() => setOpen(false)}>Sign up</Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

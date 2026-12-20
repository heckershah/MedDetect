import Link from "next/link";
import { group } from "@/lib/projectInfo";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-muted md:grid-cols-3">
        <div>
          <p className="font-bold text-brand-900">MedDetect</p>
          <p className="mt-2">AI-powered medicine identification from tablet photos</p>
        </div>
        <div>
          <p className="font-semibold text-ink">Explore</p>
          <ul className="mt-2 space-y-1">
            <li><Link href="/models" className="hover:text-brand-700">Model documentation</Link></li>
            <li><Link href="/performance" className="hover:text-brand-700">Model performance</Link></li>
            <li><Link href="/login" className="hover:text-brand-700">Log in</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-ink">Group members</p>
          <ul className="mt-2 space-y-1">
            {group.map((m) => <li key={m.roll}>{m.name} ({m.roll})</li>)}
          </ul>
        </div>
      </div>
      <p className="border-t border-line px-4 py-4 text-center text-xs text-muted">
        MedDetect gives an AI estimate, not medical advice. Never take a medicine based only on this result.
      </p>
    </footer>
  );
}

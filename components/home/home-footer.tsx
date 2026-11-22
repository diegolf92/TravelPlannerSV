import Link from "next/link";
import Image from "next/image";

export function HomeFooter() {
  return (
    <footer className="bg-navy-950 border-t border-line py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col gap-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <Link
            href="/"
            aria-label="Kai home"
            className="inline-flex items-center w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <Image
              src="/brand/kai-logo-horizontal-tagline-lime.png"
              alt="Kai — AI guided by real locals"
              width={2250}
              height={426}
              className="h-10 w-auto object-contain"
            />
          </Link>

          <nav aria-label="Footer" className="flex items-center gap-6">
            <Link
              href="/plan"
              className="text-sm text-steel hover:text-pale transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              Plan a trip
            </Link>
            <Link
              href="/trips/surf-and-volcanoes-3d"
              className="text-sm text-steel hover:text-pale transition-colors rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
            >
              Sample trip
            </Link>
          </nav>
        </div>

        <p className="text-xs text-muted">
          © 2026 Kai · Made in El Salvador
        </p>
      </div>
    </footer>
  );
}

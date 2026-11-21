import { MapPin } from "lucide-react";
import { navItems } from "@/lib/nav-items";
import { Logo } from "./logo";

export function Sidebar() {
  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-navy/10 lg:bg-white">
      <div className="flex h-20 items-center px-6">
        <Logo />
      </div>

      <nav className="flex-1 space-y-1 px-4 py-2">
        {navItems.map(({ label, icon: Icon, active }) => (
          <a
            key={label}
            href="#"
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-electric/10 text-electric"
                : "text-navy/60 hover:bg-navy/5 hover:text-navy"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
            {label}
          </a>
        ))}
      </nav>

      <div className="mx-4 mb-4 rounded-2xl border border-navy/10 bg-pale p-4">
        <div className="flex items-center gap-2 text-navy">
          <MapPin className="h-4 w-4 text-electric" strokeWidth={2.25} />
          <span className="text-sm font-semibold">Currently exploring</span>
        </div>
        <p className="mt-1 text-sm text-navy/60">El Salvador, Central America</p>
      </div>
    </aside>
  );
}

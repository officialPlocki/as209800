import Link from "next/link";
import { asnConfig } from "@/lib/asn-config";

const platformLinks = [
  { label: "Overview", href: "/" },
  { label: "Status", href: "/status" },
  { label: "Routing", href: "/routing" },
  { label: "Locations", href: "/locations" },
  { label: "Looking Glass", href: "/looking-glass" },
  { label: "Contact", href: "/contact" },
];

const legalLinks = [
  { label: "About Us", href: "/imprint" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Peering Policy", href: "/peering-policy" },
];

export default function Sidebar() {
  const externalLinks = [
    { label: "PeeringDB", href: asnConfig.external.peeringDb },
    { label: "BGP.TOOLS", href: asnConfig.external.bgpTools },
  ];

  return (
    <aside className="w-full lg:w-72 lg:min-h-screen border-b lg:border-b-0 lg:border-r border-border bg-panel/50 backdrop-blur">
      <div className="p-6 sticky top-0">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 mb-10 group">
          <span className="text-accent text-2xl group-hover:animate-pulse">◉</span>
          <span className="text-white font-bold tracking-wider">
            {asnConfig.domain.toUpperCase()}
          </span>
        </Link>

        <NavSection title="PLATFORM" items={platformLinks} />
        <NavSection title="EXTERNAL" items={externalLinks} external />
        <NavSection title="LEGAL" items={legalLinks} />
      </div>
    </aside>
  );
}

function NavSection({
  title,
  items,
  external = false,
}: {
  title: string;
  items: { label: string; href: string }[];
  external?: boolean;
}) {
  return (
    <div className="mb-8">
      <div className="text-xs text-muted tracking-widest mb-3">{title}</div>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.href}>
            {external ? (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-3 py-2 text-sm text-gray-300 hover:text-accent hover:bg-white/5 rounded transition-colors"
              >
                {item.label} ↗
              </a>
            ) : (
              <Link
                href={item.href}
                className="block px-3 py-2 text-sm text-gray-300 hover:text-accent hover:bg-white/5 rounded transition-colors"
              >
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

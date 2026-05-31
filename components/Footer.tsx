import { asnConfig } from "@/lib/asn-config";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 pt-8 border-t border-border text-xs text-muted">
      © {year} Copyright {asnConfig.imprint.companyName} - All rights reserved.
    </footer>
  );
}

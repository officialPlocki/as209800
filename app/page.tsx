import { asnConfig } from "@/lib/asn-config";
import {
  TerminalPrompt,
  Panel,
  SectionHeading,
} from "@/components/ui";
import BorderMap from "@/components/BorderMap";
import Footer from "@/components/Footer";

export default function HomePage() {
  const w = asnConfig.whois;

  const whoisRows: [string, string][] = [
    ["asn:", asnConfig.asn],
    ["org-name:", w.orgName],
    ["sponsoring-lir:", w.sponsoringLir],
    ["owner:", w.owner],
    ["status:", `[${w.status}]`],
    ["registry:", w.registry],
    ["registered:", w.registered],
    ["location:", w.location],
    ["datacenter:", w.datacenter],
    ["protection:", w.protection],
  ];

  return (
    <>
      {/* Hero */}
      <section className="mb-12">
        <TerminalPrompt command="cat /etc/asn/info" />
        <SectionHeading subtitle={asnConfig.tagline}>
          <span className="text-accent">#</span> {asnConfig.asn}
        </SectionHeading>
        <p className="text-gray-400 mt-3 max-w-2xl">
          {asnConfig.brand} Autonomous System
        </p>
        <p className="text-muted text-sm mt-1">{asnConfig.description}</p>
      </section>

      {/* Network Info */}
      <section className="mb-12">
        <TerminalPrompt command="echo $NETWORK_INFO" />
        <Panel>
          <p className="text-gray-300 leading-relaxed">{asnConfig.networkInfo}</p>
        </Panel>
      </section>

      {/* Globe */}
      <section className="mb-12">
        <TerminalPrompt command="show locations --interactive" />
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">MAP</h3>
          <div className="text-gray-300 text-sm leading-relaxed mb-4">
            <span className="text-accent">Green</span> = DNS server, <span className="text-blue-300">Blue</span> = server location.
            <br />
            Countries shaded <span className="text-accent">green</span> host our infrastructure; <span className="text-yellow-300">yellow</span> countries typically have good connectivity.
          </div>
          <BorderMap
            className="w-full"
            autoFocusToMarkers
            markers={[
              {
                id: "dns-ns3-limburg",
                kind: "dns",
                lon: 8.05,
                lat: 50.383,
                label: "Limburg an der Lahn",
                hostname: "ns3.cluster.as209800.net",
                location: { city: "Limburg an der Lahn", country: "Germany" },
              },
              {
                id: "dns-ns2-gravelines",
                kind: "dns",
                lon: 2.133333,
                lat: 50.983333,
                label: "Gravelines",
                hostname: "ns2.cluster.as209800.net",
                location: { city: "Gravelines", country: "France" },
              },
              {
                id: "dns-ns4-amsterdam",
                kind: "dns",
                lon: 4.883333,
                lat: 52.366667,
                label: "Amsterdam",
                hostname: "ns4.cluster.as209800.net",
                location: { city: "Amsterdam", country: "Netherlands" },
              },
              {
                id: "dns-ns1-eygelshoven",
                kind: "dns",
                lon: 6.069978,
                lat: 50.895648,
                label: "Eygelshoven",
                hostname: "ns1.cluster.as209800.net",
                location: { city: "Eygelshoven", country: "Netherlands" },
              },
              {
                id: "server-eygelshoven",
                kind: "server",
                lon: 6.069978,
                lat: 50.895648,
                label: "Eygelshoven (server location)",
                location: { city: "Eygelshoven", country: "Netherlands" },
              },
            ]}
          />
          <div className="text-muted text-xs mt-3">
            Tip: drag to rotate, scroll to zoom.
          </div>
        </Panel>
      </section>

      {/* Whois */}
      <section className="mb-12">
        <TerminalPrompt command={`whois ${asnConfig.asn}`} />
        <Panel>
          <div className="text-xs text-muted tracking-widest mb-4">
            REGISTRY DETAILS
          </div>
          <table className="w-full text-sm">
            <tbody>
              {whoisRows.map(([k, v]) => (
                <tr key={k} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4 text-muted w-40">{k}</td>
                  <td className="py-2 text-gray-200">
                    {v.startsWith("[") && v.endsWith("]") ? (
                      <span className="text-accent">{v}</span>
                    ) : (
                      v
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </section>

      {/* Announced Prefixes */}
      <section className="mb-12">
        <div className="text-xs text-muted tracking-widest mb-4">
          ANNOUNCED PREFIXES
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <PrefixCard label="IPv4" prefixes={asnConfig.prefixes.ipv4} />
          <PrefixCard label="IPv6" prefixes={asnConfig.prefixes.ipv6} />
        </div>
      </section>

      {/* Description */}
      <section className="mb-12">
        <TerminalPrompt command="cat /etc/asn/description" />
        <Panel>
          <p className="text-gray-300 leading-relaxed">
            {asnConfig.description2}
          </p>
        </Panel>
      </section>

      <Footer />
    </>
  );
}

function PrefixCard({
  label,
  prefixes,
}: {
  label: string;
  prefixes: { prefix: string; description: string }[];
}) {
  return (
    <Panel>
      <div className="text-xs text-accent tracking-widest mb-3">[{label}]</div>
      <ul className="space-y-3">
        {prefixes.map((p) => (
          <li key={p.prefix}>
            <div className="text-white font-semibold">{p.prefix}</div>
            <div className="text-xs text-muted mt-1">→ {p.description}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

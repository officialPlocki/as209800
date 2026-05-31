import { asnConfig } from "@/lib/asn-config";
import BorderMap from "@/components/BorderMap";
import { TerminalPrompt, Panel, SectionHeading } from "@/components/ui";
import Footer from "@/components/Footer";

/** Immer SSR zur Laufzeit, kein statisches Pre-Rendering dieser Route. */
export const dynamic = "force-dynamic";

export const metadata = {
  title: `Locations - ${asnConfig.asn}`,
};

export default function LocationsPage() {
  return (
    <>
      <section className="mb-10">
        <TerminalPrompt command="show locations --interactive" />
        <SectionHeading subtitle="Where our infrastructure lives, at a glance">
          LOCATIONS
        </SectionHeading>
        <p className="text-gray-400 mt-3 max-w-2xl">
          Built for reliability and low latency: we place critical services close
          to major European hubs and keep operations simple, transparent, and
          resilient.
        </p>
        <div className="text-gray-300 text-sm mt-4 max-w-2xl leading-relaxed border-l-2 border-accent/30 pl-4 space-y-3">
          <p>
            Unless otherwise stated, our infrastructure is operated within the European
            Union.
          </p>
          <p>
            Where any processing involves third countries outside the EU/EEA, we align
            such transfers with Chapter V GDPR—including, where applicable, reliance on an
            adequacy decision of the European Commission pursuant to{" "}
            <span className="text-white">Article 45 GDPR</span> or appropriate safeguards
            pursuant to <span className="text-white">Articles 46 et seq. GDPR</span>.
          </p>
        </div>
      </section>

      <section className="space-y-6 mb-12">
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">MAP</h3>
          <div className="text-gray-300 text-sm leading-relaxed mb-4">
            <span className="text-accent">Green</span> = DNS server,{" "}
            <span className="text-blue-300">Blue</span> = server location. Hover
            a pin for details.
            <br />
            Countries shaded{" "}
            <span className="text-accent">green</span> host our infrastructure;{" "}
            <span className="text-yellow-300">yellow</span> countries typically have
            good connectivity.
          </div>
          <BorderMap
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

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            OPERATIONS NOTES
          </h3>
          <ul className="space-y-2 text-gray-300 text-sm leading-relaxed list-disc pl-5">
            <li>
              Locations shown here are representative and may change as we
              optimize for availability and performance.
            </li>
            <li>
              If you need exact service endpoints or on-call information, reach
              out to{" "}
              <a
                href={`mailto:${asnConfig.contact.nocEmail}`}
                className="text-accent hover:underline"
              >
                {asnConfig.contact.nocEmail}
              </a>
              .
            </li>
          </ul>
        </Panel>
      </section>

      <Footer />
    </>
  );
}


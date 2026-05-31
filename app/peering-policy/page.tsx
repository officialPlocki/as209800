import { asnConfig } from "@/lib/asn-config";
import { TerminalPrompt, Panel, SectionHeading } from "@/components/ui";
import Footer from "@/components/Footer";

export const metadata = {
  title: `Peering Policy - ${asnConfig.asn}`,
};

export default function PeeringPolicyPage() {
  return (
    <>
      <section className="mb-10">
        <TerminalPrompt command="cat /etc/asn/peering-policy" />
        <SectionHeading subtitle="Guidelines for interconnection and route-server participation">
          PEERING POLICY
        </SectionHeading>
      </section>

      <section className="space-y-6">
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            SELECTIVE OPEN PEERING POLICY
          </h3>
          <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
            <p>
              We follow a selective, open peering strategy designed to balance
              performance and cost-efficiency. The main goal is to reduce
              transit dependency while delivering stable and low-latency
              connectivity for our users.
            </p>
            <p>Peering is generally preferred when a network:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>is expected to exchange meaningful traffic volume,</li>
              <li>improves latency, resilience, and routing efficiency,</li>
              <li>adds strategic value through interconnection reach.</li>
            </ul>
            <p>We additionally prioritize peers that:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>run services within our infrastructure,</li>
              <li>
                operate as customers, resellers, or partners with their own ASN,
              </li>
              <li>
                use BYOIP or comparable integration models in our network.
              </li>
            </ul>
            <p>
              These scenarios typically benefit from shorter paths and stronger
              internal traffic exchange.
            </p>
          </div>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            ROUTE SERVER PEERING
          </h3>
          <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
            <p>
              On shared interconnection platforms, we maintain an open policy
              via route servers and usually accept all available peers.
            </p>
            <p>Requirements include:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>compliance with common routing best practices,</li>
              <li>valid IRR and RPKI data,</li>
              <li>stable and clean BGP announcements.</li>
            </ul>
            <p>
              Individual peers may be filtered or suspended in case of
              operational issues or when mutual value is no longer present.
            </p>
          </div>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            TRAFFIC MANAGEMENT & ABUSE PREVENTION
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            We reserve the right to temporarily rate-limit or restrict traffic
            in cases of abusive behavior, security incidents, or to preserve
            platform stability, especially during unusual or unexpected traffic
            patterns.
          </p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            GENERAL REQUIREMENTS
          </h3>
          <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
            <ul className="list-disc pl-5 space-y-1">
              <li>no known harmful routing behavior,</li>
              <li>valid IRR and RPKI records,</li>
              <li>clear technical or economic upside for both sides.</li>
            </ul>
            <p>
              Peering is established over shared interconnection platforms
              (Internet Exchanges and/or private interconnects) where it is
              technically and economically reasonable.
            </p>
            <p>
              We may reject new requests or terminate existing sessions when no
              sustainable mutual benefit can be identified.
            </p>
          </div>
        </Panel>
      </section>

      <Footer />
    </>
  );
}

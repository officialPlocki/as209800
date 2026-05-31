import { asnConfig } from "@/lib/asn-config";
import {
  TerminalPrompt,
  Panel,
  SectionHeading,
} from "@/components/ui";
import Footer from "@/components/Footer";

export const metadata = {
  title: `Contact - ${asnConfig.asn}`,
};

export default function ContactPage() {
  const c = asnConfig.contact;

  const orgRows: [string, React.ReactNode][] = [
    ["LEGAL NAME", c.legalName],
    ["IRR AS-SET", <span className="font-mono text-xs">{c.asSet}</span>],
    ["ASN", asnConfig.asn],
    ["PEERING POLICY", c.peeringPolicy],
    ["NETWORK TYPE", c.networkType],
    ["TRAFFIC RATIO", c.trafficRatio],
  ];

  return (
    <>
      <section className="mb-10">
        <TerminalPrompt
          command={`whois -h whois.ripe.net ${asnConfig.asn}`}
        />
        <SectionHeading subtitle={`Get in touch with the ${asnConfig.asn} network operations team`}>
          CONTACT
        </SectionHeading>
      </section>

      <section className="grid md:grid-cols-2 gap-4 mb-12">
        <Panel>
          <h3 className="text-lg font-bold text-white mb-2">Email</h3>
          <a
            href={`mailto:${c.nocEmail}`}
            className="text-accent hover:underline break-all"
          >
            {c.nocEmail}
          </a>
          <p className="text-muted text-sm mt-2">
            For technical inquiries and network issues
          </p>
        </Panel>

        <Panel>
          <h3 className="text-lg font-bold text-white mb-2">PeeringDB</h3>
          <a
            href={asnConfig.external.peeringDb}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            {asnConfig.asn} ↗
          </a>
        </Panel>

        <Panel className="md:col-span-2">
          <h3 className="text-lg font-bold text-white mb-2">Abuse Reports</h3>
          <a
            href={`mailto:${c.abuseEmail}`}
            className="text-accent hover:underline break-all"
          >
            {c.abuseEmail}
          </a>
          <p className="text-muted text-sm mt-2">
            Report network abuse or security concerns
          </p>
        </Panel>
      </section>

      <section className="mb-12">
        <TerminalPrompt command="cat /etc/asn/organization" />
        <Panel>
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
            {orgRows.map(([k, v]) => (
              <div key={k}>
                <div className="text-xs text-muted tracking-widest mb-1">
                  {k}
                </div>
                <div className="text-gray-200">{v}</div>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="mb-12">
        <Panel>
          <h4 className="text-white font-semibold mb-2">Response Time</h4>
          <p className="text-gray-400 text-sm leading-relaxed">
            We typically respond to inquiries within 24-48 hours. For urgent
            network issues, please include{" "}
            <span className="text-accent font-mono">"URGENT"</span> in your
            email subject.
          </p>
        </Panel>
      </section>

      <Footer />
    </>
  );
}

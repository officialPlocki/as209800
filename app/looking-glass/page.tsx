import { asnConfig } from "@/lib/asn-config";
import {
  TerminalPrompt,
  Panel,
  Stat,
  SectionHeading,
} from "@/components/ui";
import Footer from "@/components/Footer";
import LookingGlassTerminal from "@/components/LookingGlassTerminal";

export const metadata = {
  title: `Looking Glass - ${asnConfig.asn}`,
};

const quickCommands = [
  `show bgp ipv4 unicast ${asnConfig.routes[0]?.prefix ?? "2.27.166.0/24"}`,
  `show bgp ipv6 unicast ${asnConfig.routes[1]?.prefix ?? "2a0e:97c0:c10::/44"}`,
  `show route ${asnConfig.routes[0]?.prefix ?? "2.27.166.0/24"} detail`,
  "show bgp summary",
];

export default function LookingGlassPage() {
  return (
    <>
      <section className="mb-10">
        <TerminalPrompt command="looking-glass --status" />
        <SectionHeading subtitle="Inspect live routing and BGP information from our edge">
          LOOKING GLASS
        </SectionHeading>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
        <Stat value={asnConfig.asn} label="NETWORK ASN" accent />
        <Stat value={String(asnConfig.routes.length)} label="OBSERVED ROUTES" />
        <Stat value="Online" label="SERVICE STATUS" />
      </section>

      <section className="mb-12">
        <TerminalPrompt command="show looking-glass quick-commands" />
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-4">
            QUICK COMMANDS
          </h3>
          <ul className="space-y-3">
            {quickCommands.map((command) => (
              <li
                key={command}
                className="font-mono text-sm text-gray-200 bg-black/30 border border-border rounded px-3 py-2"
              >
                {command}
              </li>
            ))}
          </ul>
        </Panel>
      </section>

      <section className="mb-12">
        <TerminalPrompt command="console --interactive" />
        <LookingGlassTerminal />
      </section>

      <section className="mb-12">
        <TerminalPrompt command="show looking-glass policies" />
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">USAGE NOTES</h3>
          <ul className="space-y-3 text-gray-300 text-sm leading-relaxed">
            <li>
              Route information is provided for diagnostic and operational
              transparency.
            </li>
            <li>
              Results can change rapidly due to upstream path updates and policy
              adjustments.
            </li>
            <li>
              The console only supports approved commands and enforces server-side
              timeouts and request limits for ping/traceroute.
            </li>
            <li>
              For peering or routing issues, please contact our NOC via{" "}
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

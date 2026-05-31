import { asnConfig } from "@/lib/asn-config";
import {
  TerminalPrompt,
  Panel,
  Stat,
  SectionHeading,
} from "@/components/ui";
import Footer from "@/components/Footer";

export const metadata = {
  title: `Routing - ${asnConfig.asn}`,
};

export default function RoutingPage() {
  return (
    <>
      <section className="mb-10">
        <TerminalPrompt command="show ip bgp summary" />
        <SectionHeading subtitle="Routing Information Base (RIB)">
          ROUTING
        </SectionHeading>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
        <Stat
          value={String(asnConfig.routes.length)}
          label="TOTAL PREFIXES"
          accent
        />
        <Stat value="100%" label="RIB CONSISTENCY" />
        <Stat value="RPKI Valid" label="ALL ROUTES SIGNED" />
      </section>

      <section className="mb-12">
        <TerminalPrompt command="show ip route" />
        <Panel className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-black/30">
                  <Th>PREFIX</Th>
                  <Th>REGION</Th>
                  <Th>ORIGIN AS</Th>
                  <Th>NEXT HOP</Th>
                  <Th>STATUS</Th>
                </tr>
              </thead>
              <tbody>
                {asnConfig.routes.map((r) => (
                  <tr
                    key={r.prefix}
                    className="border-b border-border last:border-0 hover:bg-white/5"
                  >
                    <Td className="text-white font-semibold">{r.prefix}</Td>
                    <Td>{r.region}</Td>
                    <Td className="text-accent">{r.originAs}</Td>
                    <Td className="font-mono text-xs">{r.nextHop}</Td>
                    <Td>
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-accent shadow-glow"></span>
                        {r.status}
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </section>

      <Footer />
    </>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="text-left text-xs text-muted tracking-widest font-normal px-6 py-3">
      {children}
    </th>
  );
}

function Td({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <td className={`px-6 py-4 text-gray-300 ${className}`}>{children}</td>;
}

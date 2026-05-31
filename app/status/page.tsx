import { asnConfig } from "@/lib/asn-config";
import { Panel, SectionHeading, TerminalPrompt } from "@/components/ui";
import DowntimeTracker from "@/components/DowntimeTracker";
import Footer from "@/components/Footer";

export const metadata = {
  title: `Status - ${asnConfig.asn}`,
};

export default function StatusPage() {
  return (
    <>
      <section className="mb-10">
        <TerminalPrompt command="show datacenter monitor status" />
        <SectionHeading subtitle="Availability checks from the current datacenter vantage point">
          STATUS
        </SectionHeading>
      </section>

      <section className="mb-12">
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            STATUS TRACKER
          </h3>
          <DowntimeTracker />
        </Panel>
      </section>

      <Footer />
    </>
  );
}

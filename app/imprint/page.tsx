import { asnConfig } from "@/lib/asn-config";
import {
  TerminalPrompt,
  Panel,
  SectionHeading,
} from "@/components/ui";
import Footer from "@/components/Footer";

export const metadata = {
  title: `Imprint - ${asnConfig.asn}`,
};

export default function ImprintPage() {
  const i = asnConfig.imprint;

  return (
    <>
      <section className="mb-10">
        <TerminalPrompt command="cat /etc/legal/imprint" />
        <SectionHeading subtitle="Legal information">
          ABOUT US
        </SectionHeading>
      </section>

      <section className="space-y-6">
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">COMPANY</h3>
          <p className="text-white font-bold">{i.companyName}</p>
          <p className="text-gray-300">{i.address}</p>
          <p className="text-gray-300">{i.city}</p>
          <p className="text-gray-300">{i.country}</p>
          <br />
          <p className="text-gray-300">VAT No.: {i.vatid}</p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">CONTACT</h3>
          <p className="text-gray-300">
            <span className="text-muted">E-Mail: </span>
            <a href={`mailto:${i.email}`} className="text-accent hover:underline">
              {i.email}
            </a>
          </p>
          <p className="text-gray-300">
            <span className="text-muted">Phone: </span>
            {i.phone}
          </p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">REPRESENTED BY ITS PARTNERS</h3>
          <p className="text-gray-300">{i.represented}</p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            PRIVACY AT A GLANCE
          </h3>
          <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
            <p>
              This section summarizes how personal data is handled when you use
              this website. Personal data means any information that can be used
              to identify you directly or indirectly.
            </p>

            <p>
              The controller responsible for processing data on this website is
              listed above and is your primary contact for all privacy-related
              questions.
            </p>

            <p>
              We process data you actively provide to us (for example via
              communication) and technical access data that is collected
              automatically when you visit the site, such as browser type,
              operating system, and access time.
            </p>

            <p>
              We use this data to ensure stable and error-free operation of the
              website. In certain cases, data may also be evaluated for
              statistical insights into website usage.
            </p>

            <p>
              You can request information about your stored personal data at any
              time, including origin, recipients, and purpose, free of charge.
              You also have the right to request correction, restriction, or
              deletion of your data and can contact us at the address shown
              above.
            </p>

            <p>
              Data transfer on this website is protected by encryption to reduce
              the risk of unauthorized access.
            </p>
          </div>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            LIABILITY FOR LINKS
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            Our website may contain links to external third-party websites. We
            have no influence over their content and therefore cannot accept
            liability for it. Responsibility for linked content always lies with
            the respective provider or operator. Linked pages were checked for
            legal compliance at the time the links were created. Ongoing
            monitoring without specific indications of a violation is not
            reasonable. If we become aware of legal violations, we will remove
            the affected links without delay.
          </p>
        </Panel>

      </section>

      <Footer />
    </>
  );
}

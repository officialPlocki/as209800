import { asnConfig } from "@/lib/asn-config";
import { TerminalPrompt, Panel, SectionHeading } from "@/components/ui";
import Footer from "@/components/Footer";

export const metadata = {
  title: `Privacy Policy - ${asnConfig.asn}`,
};

export default function PrivacyPage() {
  const i = asnConfig.imprint;

  return (
    <>
      <section className="mb-10">
        <TerminalPrompt command="cat /etc/legal/privacy-policy" />
        <SectionHeading subtitle="Information about the processing of personal data">
          PRIVACY POLICY
        </SectionHeading>
        <p className="text-muted text-sm mt-3 max-w-2xl">
          This statement describes what data we process when you visit this website and
          use the features we offer. Please update it whenever you add services such as
          newsletters, analytics, embedded social content, or similar.
        </p>
      </section>

      <section className="space-y-6">
        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">CONTROLLER</h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            The controller responsible for processing personal data within the meaning of
            the General Data Protection Regulation (GDPR) is:
          </p>
          <p className="text-white font-bold mt-3">{i.companyName}</p>
          <p className="text-gray-300">{i.address}</p>
          <p className="text-gray-300">
            {i.city}, {i.country}
          </p>
          <p className="text-gray-300 mt-3">
            Represented by its partners: {i.represented}.
          </p>
          <p className="text-gray-300 mt-3">
            <span className="text-muted">Email (general): </span>
            <a href={`mailto:${i.email}`} className="text-accent hover:underline">
              {i.email}
            </a>
          </p>
          <p className="text-gray-300 mt-2">
            <span className="text-muted">Email (privacy): </span>
            <a
              href={`mailto:${i.privacyEmail}`}
              className="text-accent hover:underline font-semibold"
            >
              {i.privacyEmail}
            </a>
          </p>
          <p className="text-gray-300">
            <span className="text-muted">Phone: </span>
            {i.phone}
          </p>
          <p className="text-muted text-xs mt-4 leading-relaxed">
            We have not appointed a statutory data protection officer. For privacy matters,
            requests under Articles&nbsp;15–21 GDPR, and complaints, please contact{" "}
            <a href={`mailto:${i.privacyEmail}`} className="text-accent hover:underline">
              {i.privacyEmail}
            </a>.
          </p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            PURPOSES OF PROCESSING
          </h3>
          <ul className="list-disc pl-5 space-y-2 text-gray-300 text-sm leading-relaxed">
            <li>
              Providing and operating this website (delivering content, security, error
              analysis).
            </li>
            <li>
              Handling contact requests sent by email (content of your message, metadata
              such as sender address and time of transmission).
            </li>
            <li>
              Providing the Looking Glass (network diagnostics): running ping/traceroute
              and limiting abuse (rate limiting).
            </li>
            <li>
              Optionally enriching IP addresses that appear in output with publicly
              available routing/location hints (see below), when this feature is enabled on
              the server.
            </li>
          </ul>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">LEGAL BASIS</h3>
          <ul className="list-disc pl-5 space-y-2 text-gray-300 text-sm leading-relaxed">
            <li>
              <span className="text-white">Article 6(1)(f) GDPR</span> (legitimate
              interests): operating, securing, and preventing misuse of the website and
              Looking Glass; communication with interested parties and partners.
            </li>
            <li>
              <span className="text-white">Article 6(1)(b) GDPR</span>, where processing
              is necessary for pre-contractual steps or performance of a contract.
            </li>
            <li>
              <span className="text-white">Article 6(1)(a) GDPR</span>, where you consent
              to specific processing (e.g. future newsletters).
            </li>
          </ul>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            CATEGORIES OF DATA
          </h3>
          <ul className="list-disc pl-5 space-y-2 text-gray-300 text-sm leading-relaxed">
            <li>
              When you visit the site: e.g. IP address, date and time of the request,
              requested resource, HTTP status, amount of data transferred, referrer,
              browser and operating system (User-Agent), if logged by the server or
              hosting environment.
            </li>
            <li>
              Email contact: sender address, message content, time of transmission, and
              metadata required to handle the request.
            </li>
            <li>
              Looking Glass: targets you enter (IP or hostname), technical diagnostic
              results, and an identifier for rate limiting (e.g. from proxy headers such
              as X-Forwarded-For / X-Real-IP, if present).
            </li>
            <li>
              Optional IP-related information for IPs shown in output via an external
              provider (see “Recipients”), when configured on the server.
            </li>
          </ul>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">RETENTION</h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            Server and access logs are kept only as long as needed for security,
            troubleshooting, or legal retention—typically a few weeks, unless a longer
            retention obligation applies.
          </p>
          <p className="text-gray-300 text-sm leading-relaxed mt-3">
            Emails and related data are deleted once the request is completed and no legal
            retention duties conflict.
          </p>
          <p className="text-gray-300 text-sm leading-relaxed mt-3">
            Looking Glass rate-limiting data is discarded after the configured time windows
            expire (in-memory).
          </p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">RECIPIENTS</h3>
          <ul className="list-disc pl-5 space-y-2 text-gray-300 text-sm leading-relaxed">
            <li>
              <span className="text-white">Hosting / infrastructure:</span> Operating the
              website may involve hosting providers or data centres; they may process data
              on our behalf as processors where applicable.
            </li>
            <li>
              <span className="text-white">Looking Glass – optional IPinfo:</span> If an
              IPinfo API configuration is active on the server, IP addresses identifiable
              from the output may be transmitted to{" "}
              <span className="text-gray-200">
                IPinfo Inc., 300 Lenora Street #516, Seattle, WA 98136, USA
              </span>{" "}
              to display ASN/country information (transfer to a third country outside the
              EU/EEA possible). Such transfers are carried out in accordance with Articles
              44 et seq. GDPR where applicable. The provider’s privacy information:{" "}
              <a
                href="https://ipinfo.io/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline break-all"
              >
                (https://ipinfo.io/privacy)
              </a>
              .
            </li>
            <li>
              We do not transfer data to <span className="text-white">other</span> third
              parties—except to the recipients described above and where we are legally
              required to disclose data (e.g. to authorities).
            </li>
            <li>
              <span className="text-white">Third-country transfers (hosting / servers):</span>{" "}
              Where personal data is processed in a third country, we do so only on a
              basis permitted under Chapter V GDPR, including in particular an adequacy decision of
              the European Commission pursuant to{" "}
              <span className="text-white">Article 45 GDPR</span>, where one covers the
              destination, or appropriate safeguards pursuant to{" "}
              <span className="text-white">Articles 46 et seq. GDPR</span>, where
              applicable.
            </li>
          </ul>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">YOUR RIGHTS</h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            Where the legal requirements are met, you have the right to access (Article
            15 GDPR), rectification (Article 16 GDPR), erasure (Article 17 GDPR),
            restriction of processing (Article 18 GDPR), data portability (Article 20
            GDPR), and to object to processing (Article 21 GDPR). You may also withdraw
            consent with effect for the future.
          </p>
          <p className="text-gray-300 text-sm leading-relaxed mt-3">
            You have the right to lodge a complaint with a supervisory authority. Depending
            on your situation, another authority may be competent; for us, the supervisory
            authority at the controller’s establishment is primarily relevant.
          </p>
          <div className="mt-4 rounded border border-border bg-black/30 px-4 py-3 text-sm text-gray-300">
            <div className="text-xs text-muted tracking-widest mb-2">
              SUPERVISORY AUTHORITY (OUR ESTABLISHMENT)
            </div>
            <p className="text-gray-200 font-semibold">
              The State Commissioner for Data Protection and Freedom of Information
              Baden-Württemberg (LfDI BW)
            </p>
            <p className="text-muted text-xs mt-1 italic">
              Landesbeauftragte für Datenschutz und Informationsfreiheit Baden-Württemberg
            </p>
            <p className="mt-2">Lautenschlagerstraße 20</p>
            <p>70173 Stuttgart, Germany</p>
            <p className="text-muted text-xs mt-2">
              Website:{" "}
              <a
                href="https://www.baden-wuerttemberg.datenschutz.de/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline break-all"
              >
                baden-wuerttemberg.datenschutz.de
              </a>
            </p>
          </div>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            WITHDRAWAL OF CONSENT
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            Where we process data on the basis of your consent, you may withdraw it at
            any time with effect for the future. Lawfulness of processing before withdrawal
            remains unaffected.
          </p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">
            COOKIES, TRACKING, SOCIAL MEDIA
          </h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            As of now, this website does <span className="text-white">not</span> use
            marketing/analytics tools (e.g. Google Analytics), social plugins with
            automatic data transfer, or non-essential marketing cookies.
          </p>
          <p className="text-gray-300 text-sm leading-relaxed mt-3">
            Technically necessary or session-related storage may still occur via your
            browser or the framework; update this section if you introduce specific
            cookies or consent banners.
          </p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">SECURITY</h3>
          <p className="text-gray-300 text-sm leading-relaxed">
            We implement appropriate technical and organisational measures to protect your
            data against unauthorised access, loss, or misuse (including TLS in transit,
            access restrictions, and keeping software reasonably up to date).
          </p>
        </Panel>

        <Panel>
          <h3 className="text-xs text-muted tracking-widest mb-3">VERSION</h3>
          <p className="text-muted text-sm">
            Last updated: <span className="text-gray-300">7 May 2026</span>{" "}
            <span className="text-muted">(07/05/2026)</span>
          </p>
          <p className="text-muted text-sm mt-3">
            We may update this privacy policy when legal requirements or our services
            change.
          </p>
        </Panel>
      </section>

      <Footer />
    </>
  );
}

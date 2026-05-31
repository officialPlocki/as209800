/**
 * Central configuration for the AS209800 site.
 */

export const asnConfig = {
  // ─── Branding ──────────────────────────────────────────────
  asn: "AS209800",
  asnNumber: "209800",
  brand: "ZEMA",
  domain: "as209800.net",
  tagline: "Philippe Simon Pflug trading as Niesmann-Pflug ZEMA GbR",
  description: "Home of ZEMA, a brand of Niesmann-Pflug ZEMA GbR powering elizon.app, Zyneon, Vera and more.",

  // ─── Whois / Registry ──────────────────────────────────────
  whois: {
    orgName: "Philippe Simon Pflug trading as Niesmann-Pflug ZEMA GbR",
    sponsoringLir: "Securebit AG",
    owner: "Philippe Simon Pflug",
    status: "ACTIVE",
    registry: "RIPE NCC",
    registered: "2026-04-21",
    location: "Germany",
    datacenter: "Skylink Data Center B.V.",
    protection: "PletX / Voxility",
  },

  // ─── Network Info ──────────────────────────────────────────
  networkInfo:
    "ZEMA operates this ASN for our infrastructure and webservices provided by zema.gg and elizon.app .",

  description2:
    "This network is operated by ZEMA for use inside of the RIPE region.",

  // ─── Datacenter Configuration ───────────────────────────────
  datacenters: [
    {
      id: "skylink-nl",
      name: "Skylink Data Center B.V. (NL)",
      country: "NL",
      monitoringTargets: ["2.27.166.1", "2a0e:97c0:c10::1"],
    },
  ],

  // ─── Announced Prefixes ────────────────────────────────────
  prefixes: {
    ipv4: [
      { prefix: "2.27.166.0/24", description: "Used at Skylink Data Center B.V." },
    ],
    ipv6: [
      { prefix: "2a0e:97c0:c10::/44", description: "Main allocation" },
    ],
  },

  // ─── Routing ───────────────────────────────────────────────
  routes: [
    {
      prefix: "2.27.166.0/24",
      region: "NL",
      originAs: "AS209800",
      nextHop: "2.27.166.1",
      status: "Active",
    },
    {
      prefix: "2a0e:97c0:c10::/44",
      region: "NL",
      originAs: "AS209800",
      nextHop: "2a0e:97c0:c10::1",
      status: "Active",
    },
  ],

  // ─── Upstreams ─────────────────────────────────────────────
  upstreams: [
    {
      name: "Ferdinand Zink trading as Tube-Hosting",
      asn: "AS49581",
      url: "https://tube-hosting.com/",
      label: "Upstream Provider",
      region: "NL",
      description: "Upstream Provider for PletX DDoS Protection",
    },
    {
      name: "Skylink Data Center B.V.",
      asn: "AS44592",
      url: "https://www.skylink-data-center.nl",
      label: "Upstream Provider",
      region: "NL",
      description: "Upstream Provider for Voxility DDoS Protection",
    },
  ],

  // ─── Contact ───────────────────────────────────────────────
  contact: {
    nocEmail: "noc@zema.gg",
    abuseEmail: "abuse@zema.gg",
    peeringDbId: "42303",
    legalName: "Niesmann-Pflug ZEMA GbR",
    asSet: "AS-ZEMA",
    peeringPolicy: "Selective",
    networkType: "Hosting / Business",
    trafficRatio: "Balanced",
  },

  // ─── External links ────────────────────────────────────────
  external: {
    peeringDb: "https://www.peeringdb.com/net/42303",
    bgpTools: "https://bgp.tools/as/209800",
  },

  // ─── Imprint ───────────────────────────────────────────────
  imprint: {
    companyName: "Niesmann-Pflug ZEMA GbR",
    address: "Hardenburgweg 19",
    city: "76187 Karlsruhe",
    country: "Germany",
    represented: "Philippe Simon Pflug and Daniel Niesmann",
    email: "hello@zema.gg",
    /** Dedicated inbox for GDPR / privacy requests (shown on privacy policy). */
    privacyEmail: "privacy@zema.gg",
    phone: "+49 (0) 721 2766337-0",
    vatid: "DE461818725",
  },
};

export type AsnConfig = typeof asnConfig;

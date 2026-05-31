# AS209800 ASN-Seite (Next.js 15)

Eine schlichte, terminal-inspirierte Info-Seite für ein Autonomous System –
strukturell angelehnt an `as204464.net`, aber mit eigener Identität für AS209800.

## Stack

- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS 3

## Quickstart

```bash
npm install
npm run dev
```

Dann auf [http://localhost:3000](http://localhost:3000).

Build:
```bash
npm run build
npm run start
```

## Daten anpassen

**Alle ASN-spezifischen Inhalte stehen zentral in `lib/asn-config.ts`.**
Felder, die du noch ausfüllen musst, sind dort mit `// TODO` markiert. Ein Auszug:

- `brand`, `domain`, `tagline`, `description`
- `whois.*` – Org-Name, LIR, Owner, Datacenter, Registrierungsdatum, …
- `prefixes.ipv4` / `prefixes.ipv6` – angekündigte Prefixe
- `routes` – Routing-Tabelle (für `/routing`)
- `upstreams` – Liste der Transit-Provider (für `/upstreams`)
- `contact.*` – NOC- / Abuse-E-Mail, AS-SET, PeeringDB-ID
- `external.peeringDb` – die echte PeeringDB-URL deines Netzes
- `imprint.*` – Impressumsdaten

Sobald die Config gefüllt ist, übernehmen alle Seiten die Werte automatisch.

## Seitenstruktur

| Pfad         | Inhalt                                            |
| ------------ | ------------------------------------------------- |
| `/`          | Overview – Whois, Prefixe, Beschreibung           |
| `/routing`   | RIB / Routing Tabelle                             |
| `/upstreams` | Liste der Transit-Provider                        |
| `/contact`   | NOC, Abuse, Org-Details                           |
| `/imprint`   | Impressum (§ 5 TMG)                               |
| `/login`     | Admin-Login Stub (Auth-Logik noch zu implementieren) |

## Anpassen des Looks

- Farben: `tailwind.config.ts` (`bg`, `panel`, `border`, `accent`, `muted`)
- Globaler Style + Hintergrund-Grid: `app/globals.css`
- Layout / Navigation: `components/Sidebar.tsx`

## Hinweis

Der Login ist nur ein UI-Stub. Wenn du echte Auth brauchst, häng z.B.
`next-auth` oder eine eigene API-Route an.

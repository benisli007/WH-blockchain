import Link from "next/link";

/* Shared site chrome so every page carries the same identity: top bar with
   brand + nav slot, and a centered footer with dot-separated links whose
   underlines draw in from the left on hover (React Bits nav pattern). */

export function SiteHeader({ children, center = "DON'T TRUST THE ANSWER · VERIFY IT" }: { children?: React.ReactNode; center?: string }) {
  return <header className="topbar"><Link className="brand" href="/"><span className="brand-mark small"><span>EC</span></span>Evidence Court</Link><div className="topbar-center"><span className="status-dot" />{center}</div><nav>{children ?? <><Link className="text-button" href="/methodology">Methodology</Link><Link className="text-button" href="/setup">Setup</Link></>}</nav></header>;
}

export function SiteFooter() {
  const links: Array<[string, string]> = [["Methodology", "/methodology"], ["Integration setup", "/setup"], ["Source repository", "https://github.com/benisli007/WH-blockchain"]];
  return <footer className="site-footer">
    <svg className="site-footer-mark" viewBox="0 0 64 64" role="img" aria-label="Evidence Court seal">
      <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" strokeWidth=".7" opacity=".5" />
      <g fill="currentColor" opacity=".85">
        <path d="M32 14 L36 30 L32 32 Z" /><path d="M50 32 L34 36 L32 32 Z" /><path d="M32 50 L28 34 L32 32 Z" /><path d="M14 32 L30 28 L32 32 Z" />
      </g>
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity=".9">
        <line x1="24" y1="20" x2="40" y2="42" /><line x1="40" y1="20" x2="24" y2="42" /><line x1="19" y1="27" x2="45" y2="27" />
      </g>
      <circle cx="32" cy="32" r="1.8" fill="var(--bg)" stroke="currentColor" strokeWidth="1" />
    </svg>
    <p className="site-footer-brand">evidence court</p>
    <p className="site-footer-tagline">An evidence-bound investigation workspace for Ethereum flows. Inspect the raw data. Challenge every conclusion.</p>
    <nav className="site-footer-nav" aria-label="Footer">
      <ul>{links.map(([label, href]) => <li key={href}>{href.startsWith("http") ? <a href={href} target="_blank" rel="noreferrer">{label}</a> : <Link href={href}>{label}</Link>}</li>)}</ul>
    </nav>
    <p className="site-footer-copy">© {new Date().getFullYear()} Evidence Court · Local-first investigation artifacts · Demo data is synthetic, live data is one RPC source</p>
  </footer>;
}

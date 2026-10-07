import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Aurora } from "@/components/fx";

export default function NotFound() {
  return <><SiteHeader /><main className="page-shell"><Aurora /><div className="not-found">
    <div className="eyebrow"><span>404</span> RECORD NOT FOUND</div>
    <h1>No such case.</h1>
    <p>This investigation artifact does not exist in the local store, or the link is malformed. The URL of a case looks like <code>/?case=&lt;id&gt;</code> and only works on the machine that holds the .data store.</p>
    <Link className="primary-button" href="/">BACK TO THE COURTROOM</Link>
  </div></main><SiteFooter /></>;
}

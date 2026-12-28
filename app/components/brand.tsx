import { Link } from "react-router";

export function Brand({ to = "/" }: { to?: string }) {
  return <Link className="hyfe-brand" to={to} aria-label="Hyfe home"><svg aria-hidden="true" viewBox="0 0 34 34" width="31" height="31" fill="none"><path d="M17 2 31 9v16l-14 7L3 25V9L17 2Z" stroke="currentColor" strokeWidth="1.5"/><path d="m3 9 14 8L31 9M17 17v15M10 5.5l14 8v15M24 5.5l-14 8v15" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round"/></svg><span>hyfe<span className="hyfe-brand-dot">.</span></span></Link>;
}

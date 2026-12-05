import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page narrow empty-state">
      <p className="eyebrow">Page not found</p>
      <h1>There is nothing at this address.</h1>
      <Link className="button primary" href="/">Choose a research type</Link>
    </div>
  );
}

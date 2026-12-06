import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page narrow empty-state">
      <h1 className="title-1">There is nothing at this address.</h1>
      <p className="lede">The page may have moved, or the link was mistyped.</p>
      <Link className="button primary" href="/">Choose a research type</Link>
    </div>
  );
}

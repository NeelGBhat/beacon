/** Re-mounts on every navigation so each screen arrives with the same short entrance. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="route">{children}</div>;
}

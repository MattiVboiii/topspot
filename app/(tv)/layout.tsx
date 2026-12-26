import "./tv.css";

export default function TvLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="tv-shell">{children}</div>;
}
import "../globals.css";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="party-shell flex min-h-full flex-1 flex-col">{children}</div>
  );
}
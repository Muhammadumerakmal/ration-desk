type SectionCardProps = {
  id: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export default function SectionCard({
  id,
  title,
  subtitle,
  children,
}: SectionCardProps) {
  const headingId = `${id}-heading`;

  return (
    <section className="card" id={id} aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      {subtitle && <p className="card__subtitle">{subtitle}</p>}
      {children}
    </section>
  );
}

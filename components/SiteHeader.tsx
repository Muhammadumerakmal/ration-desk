const NAV_ITEMS = [
  { href: "#families", label: "Families" },
  { href: "#stock", label: "Stock" },
  { href: "#distribution", label: "Distribution" },
  { href: "#reports", label: "Reports" },
];

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a className="site-header__brand" href="#main">
          Ration <span>Desk</span>
        </a>
        <nav className="site-nav" aria-label="Sections">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

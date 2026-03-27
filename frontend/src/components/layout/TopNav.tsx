import { NavLink } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/meta", label: "Meta", end: true },
  { to: "/run", label: "Run Map", end: false },
  { to: "/character", label: "Chronicle", end: false },
];

export function TopNav() {
  return (
    <nav className="top-nav">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

import { Dumbbell, Clock, Heart, User as UserIcon } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/", icon: Dumbbell, label: "训练" },
  { to: "/history", icon: Clock, label: "记录" },
  { to: "/matches", icon: Heart, label: "匹配" },
  { to: "/profile", icon: UserIcon, label: "我的" },
];

export default function Layout() {
  return (
    <>
      <Outlet />
      <nav className="bottom-nav">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `nav-item${isActive ? " active" : ""}`
            }
          >
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

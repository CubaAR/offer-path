import { NavLink } from 'react-router-dom';
import { navigationItems } from '../../config/navigation';

export function HeaderNavLinks({ onNavigate }) {
  return (
    <div className="flex flex-col gap-1 md:mx-auto md:flex-row md:items-center md:gap-1">
      {navigationItems.map(({ href, label, icon: Icon }) => (
        <NavLink
          key={href}
          to={href}
          className={({ isActive }) =>
            `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isActive
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
          onClick={onNavigate}
        >
          <Icon size={15} strokeWidth={2} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Users, Truck, UserCheck, MapPin, Fuel, Wrench, FileSpreadsheet, LayoutDashboard, Route } from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!user) return null;

  const navSections = [
    {
      title: 'Operations',
      items: [
        { name: 'Overview', path: '/overview', icon: LayoutDashboard, roles: ['ADMIN', 'FLEET_MANAGER'] },
        { name: 'My trips', path: '/driver', icon: MapPin, roles: ['DRIVER'] },
        { name: 'Trips', path: '/trips', icon: MapPin, roles: ['ADMIN', 'FLEET_MANAGER'] },
        { name: 'Route planner', path: '/route-planner', icon: Route, roles: ['ADMIN', 'FLEET_MANAGER'] },
      ],
    },
    {
      title: 'Fleet',
      items: [
        { name: 'Vehicles', path: '/vehicles', icon: Truck, roles: ['ADMIN', 'FLEET_MANAGER'] },
        { name: 'Drivers', path: '/drivers', icon: UserCheck, roles: ['ADMIN', 'FLEET_MANAGER'] },
        { name: 'Maintenance', path: '/maintenance', icon: Wrench, roles: ['ADMIN', 'FLEET_MANAGER'] },
        { name: 'Fuel', path: '/fuel', icon: Fuel, roles: ['ADMIN', 'FLEET_MANAGER', 'DRIVER'] },
      ],
    },
    {
      title: 'Admin',
      items: [
        { name: 'Reports', path: '/reports', icon: FileSpreadsheet, roles: ['ADMIN', 'FLEET_MANAGER'] },
        { name: 'Users', path: '/admin', icon: Users, roles: ['ADMIN'] },
      ],
    },
  ];

  return (
    <aside className="w-60 bg-slate-950 border-r border-slate-800 flex flex-col flex-shrink-0 h-[calc(100vh-4rem)] sticky top-16 select-none overflow-y-auto">
      <nav className="px-3 py-5 space-y-6" aria-label="Main">
        {navSections.map((section, sIdx) => {
          const visibleItems = section.items.filter((item) =>
            item.roles.includes(user.role)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={sIdx} className="space-y-0.5">
              <div className="px-3 pb-2 font-mono text-[0.68rem] tracking-[0.14em] uppercase text-slate-500">
                {section.title}
              </div>
              {visibleItems.map((item, iIdx) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={iIdx}
                    to={item.path}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 px-3 py-2 text-[0.92rem] font-medium transition-colors ${
                        isActive
                          ? 'signboard-sm'
                          : 'text-slate-300 hover:bg-slate-900 hover:text-slate-100'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                        <span className="truncate">{item.name}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>
      {/* Local fleet time, the way a control room shows it */}
      <div className="mt-auto px-6 py-4 border-t border-slate-800 font-mono text-[0.7rem] tracking-[0.1em] text-slate-500">
        INDIA_<span className="text-blue-400">{now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' })}</span> IST
      </div>
    </aside>
  );
};

export default Sidebar;

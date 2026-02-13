import { cn } from '@/lib/utils';
import type { MenuItem, Module } from '@/App';

interface SidebarProps {
  menuItems: MenuItem[];
  activeModule: Module;
  onNavigate: (module: Module) => void;
}

export default function Sidebar({ menuItems, activeModule, onNavigate }: SidebarProps) {
  return (
    <aside className="w-20 bg-card border-r border-border flex flex-col items-center py-6 space-y-2">
      <div className="mb-8 text-primary font-bold text-xl">
        PDV
      </div>
      
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeModule === item.id;
        
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'w-14 h-14 rounded-lg flex items-center justify-center transition-all',
              'hover:bg-muted',
              isActive && 'bg-primary/10 text-primary'
            )}
            title={item.label}
          >
            <Icon size={24} weight={isActive ? 'fill' : 'regular'} />
          </button>
        );
      })}
    </aside>
  );
}

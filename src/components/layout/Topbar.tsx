import { useState } from 'react';
import { MagnifyingGlass, User } from '@phosphor-icons/react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Module } from '@/App';

interface TopbarProps {
  onNavigate: (module: Module) => void;
}

export default function Topbar({ onNavigate }: TopbarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <header className="h-16 bg-card border-b border-border px-6 flex items-center justify-between">
      <div className="flex items-center gap-4 flex-1 max-w-2xl">
        <div className="relative flex-1">
          <MagnifyingGlass 
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" 
            size={20} 
          />
          <Input
            type="text"
            placeholder="Buscar produtos, clientes... (Ctrl+K)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          onClick={() => onNavigate('pos')}
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
        >
          Nova Venda <span className="ml-2 text-xs opacity-75">(F2)</span>
        </Button>
        
        <Button variant="ghost" size="icon" className="rounded-full">
          <User size={20} />
        </Button>
      </div>
    </header>
  );
}

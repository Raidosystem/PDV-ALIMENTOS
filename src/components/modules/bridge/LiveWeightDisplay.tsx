import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Scales, TrendUp, TrendDown, Minus } from '@phosphor-icons/react';
import { WeightReading } from '@/lib/bridge-service';

interface LiveWeightDisplayProps {
  reading: WeightReading | null;
  isConnected: boolean;
}

export default function LiveWeightDisplay({ reading, isConnected }: LiveWeightDisplayProps) {
  const [previousWeight, setPreviousWeight] = useState<number | null>(null);
  const [trend, setTrend] = useState<'up' | 'down' | 'stable'>('stable');

  useEffect(() => {
    if (reading && previousWeight !== null) {
      const diff = reading.weight - previousWeight;
      if (Math.abs(diff) < 0.001) {
        setTrend('stable');
      } else if (diff > 0) {
        setTrend('up');
      } else {
        setTrend('down');
      }
    }
    if (reading) {
      setPreviousWeight(reading.weight);
    }
  }, [reading, previousWeight]);

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendUp size={24} weight="bold" className="text-secondary" />;
      case 'down':
        return <TrendDown size={24} weight="bold" className="text-accent" />;
      default:
        return <Minus size={24} weight="bold" className="text-muted-foreground" />;
    }
  };

  const formatWeight = (weight: number, unit: string) => {
    if (unit === 'g') {
      return `${weight.toFixed(1)} g`;
    } else if (unit === 'lb') {
      return `${weight.toFixed(3)} lb`;
    } else {
      return `${weight.toFixed(3)} kg`;
    }
  };

  if (!isConnected) {
    return (
      <Card className="p-6 bg-muted/50">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-muted rounded-lg">
            <Scales size={32} weight="regular" className="text-muted-foreground" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Peso Atual</div>
            <div className="text-2xl font-bold font-mono text-muted-foreground">
              ---
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Aguardando conexão
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 bg-gradient-to-br from-secondary/10 to-secondary/5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-secondary/20 rounded-lg">
            <Scales size={32} weight="fill" className="text-secondary" />
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Peso Atual</div>
            <div className="text-3xl font-bold font-mono">
              {reading ? formatWeight(reading.weight, reading.unit) : '0.000 kg'}
            </div>
            <div className="flex items-center gap-2 mt-1">
              {reading?.stable ? (
                <Badge variant="default" className="text-xs">
                  Estável
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs">
                  Instável
                </Badge>
              )}
              {reading && (
                <span className="text-xs text-muted-foreground">
                  {new Date(reading.timestamp).toLocaleTimeString('pt-BR')}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-2">
          {getTrendIcon()}
          <span className="text-xs text-muted-foreground capitalize">{trend}</span>
        </div>
      </div>
    </Card>
  );
}

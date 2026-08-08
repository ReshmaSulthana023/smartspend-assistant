import { scoreLabel } from "@/lib/finance/analytics";
import { cn } from "@/lib/utils";

/** Circular gauge for the financial health score. */
export function ScoreRing({ score, size = 140 }: { score: number; size?: number }) {
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const { label, tone } = scoreLabel(score);
  const color = {
    success: "var(--color-success)",
    info: "var(--color-primary)",
    warning: "var(--color-warning)",
    danger: "var(--color-destructive)",
  }[tone];

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-secondary)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 600ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center">
            <p className="text-3xl font-semibold tabular-nums">{score}</p>
            <p className="text-xs text-muted-foreground">out of 100</p>
          </div>
        </div>
      </div>
      <span
        className={cn(
          "mt-3 rounded-full px-3 py-1 text-xs font-medium",
          tone === "success" && "bg-success/15 text-success",
          tone === "info" && "bg-primary/10 text-primary",
          tone === "warning" && "bg-warning/20 text-warning-foreground",
          tone === "danger" && "bg-destructive/10 text-destructive",
        )}
      >
        {label}
      </span>
    </div>
  );
}

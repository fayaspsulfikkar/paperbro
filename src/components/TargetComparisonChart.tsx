import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ExamRules, TargetComparisonRow } from '../lib/types';
import { formatClean, formatRequiredMark } from '../lib/precision';

export function TargetComparisonChart({
  rows,
  maxPaperMarks,
  rules,
  onSelectTarget,
}: {
  rows: TargetComparisonRow[];
  maxPaperMarks: number;
  rules: ExamRules;
  onSelectTarget: (percent: number) => void;
}) {
  const chartData = rows.map((row) => ({
    label: `${formatClean(row.targetPercent, 1)}%`,
    targetPercent: row.targetPercent,
    marks: row.isImpossible ? maxPaperMarks : row.roundedPaper,
    actualMarks: row.roundedPaper,
    isImpossible: row.isImpossible,
    isSelected: row.isSelected,
  }));

  const midTick = Math.round(maxPaperMarks / 2);

  return (
    <div className="h-[175px] w-full [&_svg]:outline-none [&_.recharts-wrapper]:outline-none">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--fg-subtle)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            axisLine={{ stroke: 'var(--border)' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, maxPaperMarks]}
            ticks={[0, midTick, maxPaperMarks]}
            tick={{ fill: 'var(--fg-subtle)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine y={maxPaperMarks} stroke="var(--border-strong)" strokeDasharray="3 3" />
          <Tooltip
            cursor={{ fill: 'var(--surface-2)', opacity: 0.35 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const item = payload[0].payload as (typeof chartData)[number];
              return (
                <div
                  className="rounded-lg border px-2.5 py-1.5 text-[12px]"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--fg)',
                  }}
                >
                  <div className="font-medium">{item.label}</div>
                  <div
                    className="font-mono-tabular"
                    style={{ color: item.isImpossible ? 'var(--error)' : 'var(--fg-muted)' }}
                  >
                    {item.isImpossible
                      ? 'Impossible'
                      : `${formatRequiredMark(item.actualMarks, rules.markingIncrement)} / ${maxPaperMarks}`}
                  </div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="marks"
            radius={[4, 4, 0, 0]}
            maxBarSize={34}
            onClick={(_data, idx) => {
              const item = typeof idx === 'number' ? chartData[idx] : undefined;
              if (item) onSelectTarget(item.targetPercent);
            }}
            style={{ cursor: 'pointer' }}
          >
            {chartData.map((entry) => (
              <Cell
                key={entry.label}
                fill={
                  entry.isImpossible
                    ? 'var(--error)'
                    : entry.isSelected
                      ? 'var(--accent)'
                      : 'var(--fg)'
                }
                fillOpacity={entry.isImpossible ? 0.42 : entry.isSelected ? 1 : 0.22}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

import { formatDuration } from '@shared/format';
import { getDateKey } from '@shared/stats';
import type { WeekDay } from '@shared/types';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface WeekChartProps {
  weekDays: WeekDay[];
}

export function WeekChart({ weekDays }: WeekChartProps) {
  const todayKey = getDateKey(Date.now());
  const hasActivity = weekDays.some((day) => day.activeSeconds > 0);

  if (!hasActivity) {
    return (
      <div className="flex h-[220px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sand bg-cream/60 px-6 text-center">
        <p className="text-sm font-extrabold text-ink">本周还没有活跃记录</p>
        <p className="text-xs font-semibold text-muted">
          喵时会在你使用电脑时自动累计时长，周一至周日的数据都会出现在这里。
        </p>
      </div>
    );
  }

  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weekDays} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E9DCC8" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#7A6F62', fontSize: 12, fontWeight: 700 }}
            dy={8}
          />
          <YAxis hide domain={[0, 'auto']} />
          <Tooltip
            cursor={{ fill: 'rgba(255, 154, 92, 0.10)' }}
            contentStyle={{
              borderRadius: 16,
              border: '2px solid #2B2A33',
              background: '#FFF8EC',
              boxShadow: '3px 3px 0 0 #2B2A33',
              fontSize: 12,
              fontWeight: 700,
              color: '#2B2A33',
            }}
            formatter={(value) => [formatDuration(Number(value)), '活跃时长']}
            labelFormatter={(label) => `${String(label)}的活跃时长`}
          />
          <Bar dataKey="activeSeconds" radius={[10, 10, 6, 6]} barSize={30}>
            {weekDays.map((day, index) => (
              <Cell
                key={day.date}
                fill={day.date === todayKey ? '#FF9A5C' : index % 2 === 0 ? '#FFD166' : '#6FC7B8'}
                stroke="#2B2A33"
                strokeWidth={2}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

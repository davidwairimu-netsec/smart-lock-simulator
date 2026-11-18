import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import type { MethodStat } from '../../types';
const COLORS = ['#38bdf8', '#34d399', '#fbbf24'];
export function MethodChart({ data }: { data: MethodStat[] }) {
  return (
    <div className="h-64 w-full px-2 py-4">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="count" nameKey="method" innerRadius={48} outerRadius={78} paddingAngle={3} stroke="none">
            {data.map((_, i) => (<Cell key={i} fill={COLORS[i % COLORS.length]} />))}
          </Pie>
          <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e2a44', borderRadius: 8, fontSize: 12, color: '#e2e8f0' }} />
          <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

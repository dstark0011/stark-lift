import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts';

const fmtTick = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function LineChartBox({ data, unit, height = 200 }: { data: { t: number; v: number }[]; unit?: string; height?: number }) {
  if (data.length === 0) return <div className="chart-empty">No data yet</div>;
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={fmtTick}
            tick={{ fill: 'var(--muted)', fontSize: 11 }}
            stroke="var(--line)"
            minTickGap={30}
          />
          <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line)" domain={['auto', 'auto']} width={48} />
          <Tooltip
            contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--text)' }}
            labelFormatter={(t) => new Date(t as number).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            formatter={(v) => [`${Math.round((v as number) * 10) / 10}${unit ? ' ' + unit : ''}`, '']}
            separator=""
          />
          <Line isAnimationActive={false} type="monotone" dataKey="v" stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--accent)' }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarChartBox({ data, unit, height = 180 }: { data: { label: string; v: number }[]; unit?: string; height?: number }) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 10 }} stroke="var(--line)" interval="preserveStartEnd" />
          <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} stroke="var(--line)" width={48} />
          <Tooltip
            cursor={{ fill: 'var(--line)' }}
            contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--text)' }}
            formatter={(v) => [`${Math.round((v as number) * 10) / 10}${unit ? ' ' + unit : ''}`, '']}
            separator=""
          />
          <Bar dataKey="v" fill="var(--accent)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

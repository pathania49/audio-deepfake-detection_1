const CELL = 2; // seconds per block

export const fmt = (s) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function Timeline({ segments, duration, time, onSeek }) {
  const n = Math.max(1, Math.ceil(duration / CELL));
  const cells = Array.from({ length: n }, (_, i) => {
    const a = i * CELL;
    const b = Math.min(a + CELL, duration);
    const hit = segments.filter((s) => s.start < a + CELL && s.end > a);
    const p = hit.length ? hit.reduce((t, s) => t + s.p, 0) / hit.length : 0;
    return { a, b, p };
  });

  return (
    <div>
      <div className="relative flex h-14 gap-px">
        {cells.map((c) => (
          <button
            key={c.a}
            onClick={() => onSeek(c.a)}
            title={`${fmt(c.a)} to ${fmt(c.b)}: ${Math.round(c.p * 100)}% synthetic`}
            aria-label={`${fmt(c.a)} to ${fmt(c.b)}, ${Math.round(c.p * 100)} percent synthetic`}
            className="h-full min-w-0 first:rounded-l-sm last:rounded-r-sm"
            style={{
              flex: Math.max(c.b - c.a, 0.1),
              background: `rgb(193 18 31 / ${0.08 + 0.92 * c.p})`,
            }}
          />
        ))}
        <div
          className="pointer-events-none absolute -top-1 -bottom-1 w-px bg-ink"
          style={{ left: `${Math.min(100, (time / duration) * 100)}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-sm text-mute">
        <span>0:00</span>
        <span>{fmt(duration)}</span>
      </div>
      <p className="mt-2 text-sm text-mute">
        Pale blocks sound natural to the model. Deeper red blocks sound more synthetic.
        Click a block to play from there.
      </p>
    </div>
  );
}

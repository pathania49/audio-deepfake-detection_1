export default function Gauge({ p, color }) {
  return (
    <svg viewBox="0 0 200 115" className="w-56 mx-auto">
      <path d="M 10 105 A 90 90 0 0 1 190 105" fill="none" stroke="#ece6fa" strokeWidth="16" strokeLinecap="round" />
      <path d="M 10 105 A 90 90 0 0 1 190 105" fill="none" stroke={color} strokeWidth="16"
            strokeLinecap="round" pathLength="100" strokeDasharray={`${p * 100} 100`}
            style={{ transition: "stroke-dasharray 1s ease-out" }} />
      <text x="100" y="95" textAnchor="middle" fontSize="28" fontWeight="800" fill="#4a4568">
        {Math.round(p * 100)}%
      </text>
    </svg>
  );
}
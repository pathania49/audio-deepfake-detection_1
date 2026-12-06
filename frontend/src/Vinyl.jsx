import { useState } from "react";

function FallbackDisc() {
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <circle cx="100" cy="100" r="98" fill="#2d2a3e" />
      {[85, 75, 65, 55, 45].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#443f5e" strokeWidth="1" />
      ))}
      <path d="M 40 60 A 70 70 0 0 1 90 32" stroke="#ffffff33" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="100" r="32" fill="#ffc8dd" />
      <circle cx="88" cy="95" r="4" fill="#2d2a3e" />
      <circle cx="112" cy="95" r="4" fill="#2d2a3e" />
      <path d="M 90 108 Q 100 118 110 108" stroke="#2d2a3e" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="100" r="4" fill="#f8f4ff" />
    </svg>
  );
}

function FallbackArm() {
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <line x1="170" y1="30" x2="120" y2="120" stroke="#b8a9e8" strokeWidth="7" strokeLinecap="round" />
      <rect x="108" y="116" width="20" height="12" rx="3" fill="#8f7fd1" transform="rotate(25 118 122)" />
      <circle cx="170" cy="30" r="12" fill="#8f7fd1" />
    </svg>
  );
}

export default function Vinyl({ spinning, fast, fileKey }) {
  const [discOk, setDiscOk] = useState(true);
  const [armOk, setArmOk] = useState(true);

  return (
    <div className="relative w-72 h-72 sm:w-80 sm:h-80 mx-auto">
      {/* disc: drop-in on a new file, spin on its own layer */}
      <div key={fileKey} className={`absolute inset-0 ${fileKey ? "drop-in" : ""}`}>
        <div className={`w-full h-full vinyl-spin ${fast ? "fast" : ""} ${spinning ? "" : "paused"}`}>
          {discOk ? (
            <img src="/vinyl.png" alt="" draggable={false}
                 onError={() => setDiscOk(false)} className="w-full h-full select-none" />
          ) : <FallbackDisc />}
        </div>
      </div>

      {/* tonearm: swings in when playing or analyzing */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          transformOrigin: "85% 15%",            // tune to your pivot point
          transform: `rotate(${spinning ? 0 : -22}deg)`,
          transition: "transform 0.8s cubic-bezier(.34,1.56,.64,1)",
        }}
      >
        {armOk ? (
          <img src="/tonearm.png" alt="" draggable={false}
               onError={() => setArmOk(false)} className="w-full h-full select-none" />
        ) : <FallbackArm />}
      </div>

      {/* floating music notes while spinning */}
      {spinning && (
        <>
          <span className="note absolute -top-2 left-6 text-2xl">♪</span>
          <span className="note absolute top-0 right-10 text-2xl" style={{ animationDelay: "0.7s" }}>♫</span>
          <span className="note absolute top-2 left-1/2 text-xl" style={{ animationDelay: "1.3s" }}>♪</span>
        </>
      )}
    </div>
  );
}
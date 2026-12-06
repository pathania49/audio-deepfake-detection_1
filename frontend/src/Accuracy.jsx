// Update these numbers as you retrain. Keep the unmeasured rows honest.
const RESULTS = [
  { model: "CNN, log-mel, baseline", dev: "2.47%", test: "9.53%" },
  { model: "CNN, deeper, with augmentation", dev: "2.07%", test: "8.25%" },
  { model: "wav2vec2 (frozen) with classifier head", dev: "Not yet measured", test: "Not yet measured" },
  { model: "Held-out dataset (never trained on)", dev: "-", test: "Not yet measured" },
];

const LIMITS = [
  "Trained on ASVspoof 2019, which is clean, studio-style read speech made with older synthesis methods.",
  "Phone microphones, background noise, voice notes and heavy compression can make real speech look synthetic.",
  "Newer voice-cloning tools may not be caught, because the model has not seen them.",
  "Clips under four seconds give less reliable results.",
  "A score is evidence, not proof. Do not use it alone to accuse anyone.",
];

export default function Accuracy() {
  return (
    <div>
      <h1 className="text-4xl font-medium leading-tight">How accurate is this?</h1>
      <p className="mt-3 text-mute">
        The numbers below come from the ASVspoof 2019 logical-access benchmark. The test set
        contains attack types the model never saw during training.
      </p>

      <table className="mt-8 w-full text-left">
        <thead>
          <tr className="border-b border-ink">
            <th className="py-2 pr-4 font-semibold">Model</th>
            <th className="py-2 pr-4 font-semibold">Validation error</th>
            <th className="py-2 font-semibold">Test error</th>
          </tr>
        </thead>
        <tbody>
          {RESULTS.map((r) => (
            <tr key={r.model} className="border-b border-line align-top">
              <td className="py-3 pr-4">{r.model}</td>
              <td className="py-3 pr-4 text-mute">{r.dev}</td>
              <td className="py-3 text-mute">{r.test}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-mute">
        Error is the equal error rate (EER): the point where wrongly accepted fakes and wrongly
        rejected real clips happen equally often. Lower is better, and 0% is perfect.
      </p>

      <h2 className="mt-12 text-2xl font-medium">What it can get wrong</h2>
      <ul className="mt-3 space-y-2 border-l-2 border-crimson pl-5">
        {LIMITS.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

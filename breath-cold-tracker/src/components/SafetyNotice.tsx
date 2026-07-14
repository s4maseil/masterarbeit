export const SAFETY_POINTS = [
  'Breathwork nur im Sitzen oder Liegen durchführen.',
  'Niemals im oder am Wasser, beim Autofahren, Radfahren oder in anderen gefährlichen Situationen üben.',
  'Intensive Atemarbeit und Kältebad nicht kombinieren.',
  'Diese App gibt keine medizinischen Heilversprechen.',
  'Bei Schwangerschaft, Herz-Kreislauf-Problemen, Epilepsie oder Unsicherheit vorher medizinisch abklären.',
  'Bei Schwindel, Schmerzen, Taubheit, Panik oder Unwohlsein die Session sofort abbrechen.',
]

export const COLD_SAFETY_POINTS = [
  'Eisbäder nie alleine durchführen.',
  'Langsam steigern – Dauer und Kälte schrittweise erhöhen.',
  'Bei Schwindel, Schmerzen, Taubheit oder Unwohlsein sofort abbrechen.',
  'Keine Atemübungen im Wasser.',
  'Keine medizinischen Heilversprechen – bei gesundheitlichen Unsicherheiten medizinisch abklären.',
]

export function SafetyList({ points = SAFETY_POINTS }: { points?: string[] }) {
  return (
    <ul className="safety-list">
      {points.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  )
}

interface SafetyGateProps {
  onAccept: () => void
}

/** Blockierender Erst-Start-Dialog: muss bestätigt werden, Bestätigung wird gespeichert. */
export function SafetyGate({ onAccept }: SafetyGateProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="safety-title">
      <div className="modal card">
        <h2 id="safety-title">Sicherheitshinweis</h2>
        <p>
          Bitte lies die folgenden Hinweise sorgfältig, bevor du mit Atemübungen oder
          Kälteexposition beginnst:
        </p>
        <SafetyList />
        <button className="btn btn-primary btn-block" onClick={onAccept} autoFocus>
          Ich habe den Sicherheitshinweis gelesen und verstanden
        </button>
      </div>
    </div>
  )
}

export function ButtonRollLabel({ label }: { label: string }) {
  return (
    <span className="button-roll-window" aria-hidden="true">
      <span className="button-roll-label button-roll-current">{label}</span>
      <span className="button-roll-label button-roll-next">{label}</span>
    </span>
  );
}

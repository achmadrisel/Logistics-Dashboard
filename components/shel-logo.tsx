export function ShelLogo() {
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-sm bg-primary text-[11px] font-bold tracking-tight text-primary-foreground"
      >
        SH
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] font-bold tracking-[0.06em] text-blue-900 uppercase">
          Shelter
        </span>
        <span className="text-[10px] text-gray-500">Indonesia Gemilang</span>
      </span>
    </span>
  );
}

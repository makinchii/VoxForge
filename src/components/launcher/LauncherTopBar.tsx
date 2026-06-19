const menuItems = ["File", "Edit", "View", "Tools", "Help"];

type LauncherTopBarProps = {
  onPreferences: () => void;
  onSettings: () => void;
};

export function LauncherTopBar({
  onPreferences,
  onSettings,
}: LauncherTopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-zinc-950/95 px-5 text-sm text-zinc-300">
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-2 text-zinc-50">
          <div className="grid size-6 grid-cols-2 gap-0.5 rounded-md border border-white/15 bg-zinc-900 p-1">
            <span className="rounded-[1px] bg-zinc-100" />
            <span className="rounded-[1px] bg-zinc-500" />
            <span className="rounded-[1px] bg-zinc-600" />
            <span className="rounded-[1px] bg-zinc-300" />
          </div>
          <span className="font-semibold tracking-tight">VoxForge</span>
        </div>
        <nav className="hidden items-center gap-1 md:flex">
          {menuItems.map((item) => (
            <button
              className="rounded-md px-3 py-1.5 text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100"
              key={item}
              type="button"
            >
              {item}
            </button>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-2">
        <span className="hidden rounded-full border border-white/10 px-2.5 py-1 font-mono text-xs text-zinc-500 sm:inline-flex">
          0.8.4
        </span>
        <button
          className="rounded-md border border-white/10 px-3 py-1.5 text-zinc-300 hover:bg-white/5"
          onClick={onPreferences}
          type="button"
        >
          Preferences
        </button>
        <button
          className="rounded-md border border-white/10 px-3 py-1.5 text-zinc-300 hover:bg-white/5"
          onClick={onSettings}
          type="button"
        >
          Settings
        </button>
      </div>
    </header>
  );
}

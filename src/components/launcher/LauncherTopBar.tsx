import Image from "next/image";

type LauncherTopBarProps = {
  onPreferences: () => void;
  onSettings: () => void;
};

export function LauncherTopBar({
  onPreferences,
  onSettings,
}: LauncherTopBarProps) {
  const menuItems = [
    { label: "File" },
    { label: "Edit" },
    { label: "View" },
    { label: "Tools" },
    { label: "Preferences", onClick: onPreferences },
    { label: "Settings", onClick: onSettings },
    { label: "Help" },
  ];

  return (
    <header className="flex h-10 shrink-0 items-center justify-between border-b border-black/60 bg-zinc-800 px-3 text-[15px] text-zinc-200 shadow-[inset_0_1px_rgba(255,255,255,0.08)]">
      <div className="flex items-center">
        <nav className="hidden items-center gap-1 md:flex">
          {menuItems.map((item) => (
            <button
              className="px-2 py-0.5 leading-7 text-zinc-200 transition-colors hover:bg-zinc-700 hover:text-white"
              key={item.label}
              onClick={item.onClick}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="flex items-center py-0.5 text-zinc-50">
        <Image
          alt="VoxForge"
          className="h-8 w-auto"
          height={32}
          unoptimized
          priority
          src="/vf_logo_clean.png"
          width={226}
        />
      </div>
    </header>
  );
}

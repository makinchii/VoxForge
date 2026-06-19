type LauncherActionId =
  | "blank"
  | "local"
  | "cloud";

type ProjectActionListProps = {
  onAction: (actionId: LauncherActionId) => void;
};

const actions: Array<{
  id: LauncherActionId;
  title: string;
  description: string;
  shortcut: string;
  disabled?: boolean;
}> = [
  {
    id: "blank",
    title: "New Workspace",
    description: "Create a project folder.",
    shortcut: "N",
  },
  {
    id: "local",
    title: "Open Local Workspace",
    description: "Choose a project folder.",
    shortcut: "O",
  },
  {
    id: "cloud",
    title: "Open Cloud Workspace",
    description: "Browse synced workspaces.",
    shortcut: "C",
  },
];

export function ProjectActionList({ onAction }: ProjectActionListProps) {
  return (
    <aside className="flex min-w-60 flex-col gap-3 border border-white/10 bg-zinc-900/70 p-3 shadow-2xl shadow-black/20">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
          Start
        </p>
        <h1 className="mt-1.5 text-xl font-semibold leading-tight text-zinc-50">
          Choose a project workspace
        </h1>
      </div>
      <div className="flex flex-col gap-2">
        {actions.map((action) => (
          <button
            className={`group flex w-full items-start border p-3 text-left transition ${
              action.disabled
                ? "cursor-not-allowed border-white/5 bg-zinc-950/35 opacity-40"
                : "border-white/10 bg-zinc-950/60 hover:border-zinc-100 hover:bg-zinc-100 hover:text-zinc-950"
            }`}
            disabled={action.disabled}
            key={action.id}
            onClick={() => onAction(action.id)}
            type="button"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-zinc-100 group-hover:text-inherit">
                {action.title}
              </span>
              <span className="mt-0.5 block text-xs leading-4 text-zinc-500 group-hover:text-zinc-700">
                {action.description}
              </span>
            </span>
            <span className="px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide text-zinc-600 group-hover:text-zinc-700">
              {action.shortcut}
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
}

import type { VoxForgeProjectMetadata } from "@/core/project/types";
import { RecentProjectCard } from "./RecentProjectCard";

type RecentProjectGridProps = {
  projects: VoxForgeProjectMetadata[];
  selectedProjectId: string;
  onSelectProject: (project: VoxForgeProjectMetadata) => void;
};

export function RecentProjectGrid({
  projects,
  selectedProjectId,
  onSelectProject,
}: RecentProjectGridProps) {
  return (
    <section className="min-w-[28rem] flex-1 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/35 p-4">
      <div className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
          Recent Projects
        </p>
        <h2 className="mt-1.5 text-3xl font-semibold tracking-tight text-zinc-50">
          Open a project workspace
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-5 text-zinc-400">
          Choose a workspace folder, create a new project, or manage project
          references before entering the editor workspace.
        </p>
      </div>
      <div className="mt-4 grid max-w-3xl grid-cols-3 gap-3">
        {projects.map((project) => (
          <RecentProjectCard
            key={project.projectId}
            onSelect={onSelectProject}
            project={project}
            selected={project.projectId === selectedProjectId}
          />
        ))}
      </div>
    </section>
  );
}

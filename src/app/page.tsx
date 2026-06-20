"use client";

import { useEffect, useState } from "react";
import { EditorShell, type ProjectSaveSummary } from "@/components/editor-shell/EditorShell";
import { ConfirmDeleteProjectDialog } from "@/components/launcher/dialogs/ConfirmDeleteProjectDialog";
import { LauncherTopBar } from "@/components/launcher/LauncherTopBar";
import { ProjectActionList } from "@/components/launcher/ProjectActionList";
import { RecentProjectGrid } from "@/components/launcher/RecentProjectGrid";
import { SelectedProjectPanel } from "@/components/launcher/SelectedProjectPanel";
import { NewProjectDialog } from "@/components/launcher/dialogs/NewProjectDialog";
import { PlaceholderActionDialog } from "@/components/launcher/dialogs/PlaceholderActionDialog";
import { ProjectInstructionsDialog } from "@/components/launcher/dialogs/ProjectInstructionsDialog";
import { ProjectReferencesDialog } from "@/components/launcher/dialogs/ProjectReferencesDialog";
import { createBlankProjectMetadata } from "@/core/project/createBlankProject";
import { recentProjects } from "@/core/project/recentProjects";
import type {
  ProjectReference,
  Vec3,
  VoxForgeProjectMetadata,
} from "@/core/project/types";

type PlaceholderDialog = {
  title: string;
  message: string;
} | null;

type ActiveDialog =
  | "newProject"
  | "instructions"
  | "references"
  | "deleteProject"
  | null;

const projectsStorageKey = "voxforge.projects.v1";
const selectedProjectStorageKey = "voxforge.selectedProjectId.v1";

function readStoredProjects() {
  if (typeof window === "undefined") {
    return recentProjects;
  }

  try {
    const storedProjects = window.localStorage.getItem(projectsStorageKey);
    const parsedProjects = storedProjects
      ? (JSON.parse(storedProjects) as VoxForgeProjectMetadata[])
      : [];

    return mergeBuiltInProjects(parsedProjects.filter((project) => !isEmptySampleWorkspace(project)));
  } catch {
    return recentProjects;
  }
}

function isEmptySampleWorkspace(project: VoxForgeProjectMetadata) {
  const isNamedSample = [project.folderName, project.manifest.projectName].some(
    (name) => name.trim().toLowerCase() === "sample"
  );

  return isNamedSample && project.objectCount === 0 && project.componentCount === 0;
}

function mergeBuiltInProjects(storedProjects: VoxForgeProjectMetadata[]) {
  const storedProjectIds = new Set(storedProjects.map((project) => project.projectId));
  const missingBuiltInProjects = recentProjects.filter(
    (project) => !storedProjectIds.has(project.projectId)
  );

  return [...missingBuiltInProjects, ...storedProjects];
}

function readStoredSelectedProjectId(projects: VoxForgeProjectMetadata[]) {
  const fallbackProjectId = projects[0]?.projectId ?? "";

  if (typeof window === "undefined") {
    return fallbackProjectId;
  }

  const storedProjectId = window.localStorage.getItem(selectedProjectStorageKey);
  return projects.some((project) => project.projectId === storedProjectId)
    ? storedProjectId ?? fallbackProjectId
    : fallbackProjectId;
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
}

export default function Home() {
  const [projects, setProjects] = useState<VoxForgeProjectMetadata[]>(() =>
    readStoredProjects()
  );
  const [selectedProjectId, setSelectedProjectId] = useState(() =>
    readStoredSelectedProjectId(projects)
  );
  const selectedProject =
    projects.find((project) => project.projectId === selectedProjectId) ??
    projects[0] ??
    recentProjects[0];
  const [appMode, setAppMode] = useState<"launcher" | "editor">("launcher");
  const [, setStatusMessage] = useState("Workspace selected.");
  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const [placeholderDialog, setPlaceholderDialog] =
    useState<PlaceholderDialog>(null);

  useEffect(() => {
    window.localStorage.setItem(projectsStorageKey, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    window.localStorage.setItem(selectedProjectStorageKey, selectedProjectId);
  }, [selectedProjectId]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        appMode !== "launcher" ||
        activeDialog !== null ||
        placeholderDialog !== null ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        isTypingTarget(event.target)
      ) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "n") {
        setActiveDialog("newProject");
        setStatusMessage("Create a workspace folder.");
        return;
      }

      if (key === "o") {
        openPlaceholderDialog(
          "Open Local Project Folder",
          "Choose a workspace folder from a trusted project location."
        );
        return;
      }

      if (key === "c") {
        openPlaceholderDialog(
          "Open Cloud Project",
          "Connect to a synced workspace catalog."
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeDialog, appMode, placeholderDialog]);

  function openPlaceholderDialog(title: string, message: string) {
    setPlaceholderDialog({ title, message });
    setStatusMessage(message);
  }

  function updateSelectedProject(project: VoxForgeProjectMetadata) {
    setSelectedProjectId(project.projectId);
    setProjects((currentProjects) =>
      currentProjects.map((currentProject) =>
        currentProject.projectId === project.projectId ? project : currentProject
      )
    );
  }

  function handleCreateProject(project: {
    projectName: string;
    folderName: string;
    gridSize: Vec3;
    instructions: string;
  }) {
    const newProject = createBlankProjectMetadata({
      projectId: `project_${Date.now()}`,
      projectName: project.projectName,
      folderName: project.folderName,
      gridSize: project.gridSize,
      instructions: project.instructions,
    });

    setProjects((currentProjects) => [newProject, ...currentProjects]);
    setSelectedProjectId(newProject.projectId);
    setStatusMessage(`${newProject.folderName} created and selected.`);
    setActiveDialog(null);
  }

  function selectProject(project: VoxForgeProjectMetadata) {
    setSelectedProjectId(project.projectId);
    setStatusMessage(`${project.folderName} selected.`);
  }

  function handleLauncherAction(
    actionId: "blank" | "local" | "cloud"
  ) {
    if (actionId === "blank") {
      setActiveDialog("newProject");
      setStatusMessage("Create a workspace folder.");
      return;
    }

    if (actionId === "local") {
      openPlaceholderDialog(
        "Open Local Project Folder",
        "Choose a workspace folder from a trusted project location."
      );
      return;
    }

    if (actionId === "cloud") {
      openPlaceholderDialog(
        "Open Cloud Project",
        "Connect to a synced workspace catalog."
      );
    }
  }

  function handleProjectAction(
    action:
      | "open"
      | "instructions"
      | "references"
      | "duplicate"
      | "reveal"
      | "delete"
  ) {
    const messages = {
      open: "Workspace details opened.",
      instructions: "Editing project instructions.",
      references: "Managing project references.",
      duplicate: "Duplicate workspace from the current project state.",
      reveal: "Show this workspace in its project folder.",
      delete: "Confirm workspace deletion.",
    };

    if (action === "open") {
      setAppMode("editor");
      setStatusMessage(messages[action]);
      return;
    }

    if (action === "instructions") {
      setActiveDialog("instructions");
      setStatusMessage(messages[action]);
      return;
    }

    if (action === "references") {
      setActiveDialog("references");
      setStatusMessage(messages[action]);
      return;
    }

    if (action === "delete") {
      setActiveDialog("deleteProject");
      setStatusMessage(messages[action]);
      return;
    }

    openPlaceholderDialog(
      action === "reveal" ? "Reveal Folder" : messages[action].split(" will ")[0],
      messages[action]
    );
  }

  function handleDeleteProject() {
    if (projects.length <= 1) {
      setStatusMessage("Keep at least one workspace in the launcher.");
      return;
    }

    const nextProjects = projects.filter(
      (project) => project.projectId !== selectedProject.projectId
    );
    setProjects(nextProjects);
    setSelectedProjectId(nextProjects[0]?.projectId ?? recentProjects[0].projectId);
    setStatusMessage(`${selectedProject.folderName} removed from launcher.`);
    setActiveDialog(null);
  }

  function handleSaveInstructions(instructions: string) {
    updateSelectedProject({ ...selectedProject, instructions });
    setStatusMessage("Project instructions updated.");
    setActiveDialog(null);
  }

  function handleAddReferences(references: ProjectReference[]) {
    updateSelectedProject({
      ...selectedProject,
      references: [...selectedProject.references, ...references],
    });
    setStatusMessage(`${references.length} reference(s) stored with workspace.`);
  }

  function handleDeleteReference(referenceId: string) {
    updateSelectedProject({
      ...selectedProject,
      references: selectedProject.references.filter(
        (currentReference) => currentReference.referenceId !== referenceId
      ),
    });
    setStatusMessage("Reference removed from workspace.");
  }

  function handleProjectSaved(summary: ProjectSaveSummary) {
    updateSelectedProject({
      ...selectedProject,
      componentCount: summary.componentCount,
      lastOpenedLabel: "saved locally",
      materialCount: summary.materialCount,
      objectCount: summary.objectCount,
      sceneCount: 1,
    });
    setStatusMessage(`Workspace saved locally at ${new Date(summary.savedAt).toLocaleTimeString()}.`);
  }

  if (appMode === "editor") {
    return (
      <EditorShell
        key={selectedProject.projectId}
        onBackToLauncher={() => setAppMode("launcher")}
        onProjectSaved={handleProjectSaved}
        project={selectedProject}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-zinc-950 font-sans text-zinc-100">
      <LauncherTopBar
        onPreferences={() =>
          openPlaceholderDialog(
            "Preferences",
            "Configure launcher behavior and workspace defaults."
          )
        }
        onSettings={() =>
          openPlaceholderDialog(
            "Settings",
            "Review project, palette, provider, and workspace settings."
          )
        }
      />
      <main className="relative flex min-h-0 flex-1 gap-4 overflow-hidden bg-zinc-950 p-3">
        <ProjectActionList onAction={handleLauncherAction} />
        <RecentProjectGrid
          onSelectProject={selectProject}
          projects={projects}
          selectedProjectId={selectedProject.projectId}
        />
        <SelectedProjectPanel
          onAction={handleProjectAction}
          project={selectedProject}
        />
      </main>
      <NewProjectDialog
        onClose={() => setActiveDialog(null)}
        onCreate={handleCreateProject}
        open={activeDialog === "newProject"}
      />
      <ProjectInstructionsDialog
        key={`${selectedProject.projectId}-${selectedProject.instructions}`}
        onClose={() => setActiveDialog(null)}
        onSave={handleSaveInstructions}
        open={activeDialog === "instructions"}
        project={selectedProject}
      />
      <ProjectReferencesDialog
        onAddReferences={handleAddReferences}
        onClose={() => setActiveDialog(null)}
        onDeleteReference={handleDeleteReference}
        onStatus={setStatusMessage}
        open={activeDialog === "references"}
        project={selectedProject}
      />
      <ConfirmDeleteProjectDialog
        canDelete={projects.length > 1}
        onClose={() => setActiveDialog(null)}
        onConfirm={handleDeleteProject}
        open={activeDialog === "deleteProject"}
        project={selectedProject}
      />
      <PlaceholderActionDialog
        message={placeholderDialog?.message ?? ""}
        onClose={() => setPlaceholderDialog(null)}
        open={placeholderDialog !== null}
        title={placeholderDialog?.title ?? "VoxForge"}
      />
    </div>
  );
}

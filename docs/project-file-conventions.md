# Project File Conventions

VoxForge treats a project as a workspace folder concept, not a single scene file. A project can contain scene data, project instructions, references, assets, previews, and AI records.

Conceptual future structure:

```text
Project Folder/
  voxforge.project.json
  instructions.md
  scenes/
    main.scene.json
    variants/
  references/
    images/
    docs/
  assets/
    palettes/
    templates/
  previews/
    project-preview.png
  ai/
    prompt-history.json
    accepted-patches.json
    rejected-patches.json
    inference-log.json
```

The browser MVP represents this with local TypeScript metadata and sample scene data only. No actual operating-system folder access, persistence, import/export, cloud storage, or upload flow is implemented in this pass.

The project manifest should eventually define the active scene and the preview scene. Project instructions and reference summaries will eventually be included in AI context so OpenInfer can respect user intent without owning the workspace state.

Scene data should be summarized before sending to OpenInfer. Do not send the entire voxel grid by default. Send a compact scene summary, selected target detail when relevant, allowed scope, ownership mode, available actions, and available templates. Full voxel detail should be reserved for small selected regions or explicitly allowed raw voxel edits.

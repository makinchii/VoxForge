# AI Context Packet

The OpenInfer model should eventually receive a scoped VoxForge AI edit request, not direct access to mutate scene state.

The request should include:

- User prompt.
- Mode: `plan` or `build`.
- Compact scene summary.
- Selected target detail when available.
- Edit scope.
- Ownership mode.
- Available actions.
- Available templates.
- Project instructions.
- Relevant reference summaries.
- Constraints such as voxel limits, preservation rules, patch-only output, and raw voxel edit permission.

The model should eventually return:

- JSON `scene_patch`.
- Summary.
- Operations using the allowed action set.
- Safety metadata for scope, destructive changes, and confirmation requirements.

The app remains responsible for validation, preview, acceptance, rejection, history, and any eventual patch execution. The user owns the workspace.

This pass does not implement live JSON patch generation. This pass only builds OpenInfer route infrastructure and type/documentation groundwork for future structured patch generation.

# VoxForge Template Catalog

## Purpose

This catalog defines the first-pass template IDs that sample scenes, AI prompts, hardcoded demo patches, and future OpenInfer patch generation should reference. Templates are lightweight implementation targets, not a full asset system.

Use `Vec3 = [x, y, z]` for coordinates, bounds, transforms, and voxel positions.

## First-Pass Template Rules

- Templates are local sample data only.
- Templates should be small enough to render and reason about during the hackathon.
- Template IDs must remain stable because demo patches reference them.
- Templates should create semantic objects/components so the AI can target parts like roof, walls, door, windows, trunk, leaves, and water.
- Do not add external asset loading, cloud sync, marketplace behavior, or image upload for templates in the first pass.

## Material IDs

- `mat_wall_clay`: warm clay wall material.
- `mat_wall_stone`: muted gray stone.
- `mat_roof_red`: red roof material.
- `mat_roof_dark`: dark charcoal roof material.
- `mat_wood_dark`: dark wood for doors and beams.
- `mat_window_glow`: warm glowing window material.
- `mat_leaf_green`: green leaf material.
- `mat_trunk_brown`: brown tree trunk material.
- `mat_water_blue`: blue water material.
- `mat_ground_grass`: grass ground material.

## Object Templates

### `tpl_house_simple`

Type: `building.house`

Components:

- `walls`: `wall.exterior`
- `roof`: `roof.gable`
- `door`: `door.front`
- `windows`: `window.set`

Default bounds: `min: [0, 0, 0]`, `max: [10, 10, 10]`

Use for the sample scene's primary house object.

### `tpl_roof_japanese_curved`

Type: `roof.japanese_curved`

Components:

- `roof`: `roof.japanese_curved`
- `ridge`: `roof.ridge`
- `eaves`: `roof.eaves`

Default bounds: `min: [0, 0, 0]`, `max: [12, 5, 12]`

Use for the main roof replacement demo patch.

### `tpl_tree_oak_small`

Type: `nature.tree`

Components:

- `trunk`: `tree.trunk`
- `leaves`: `tree.canopy`

Default bounds: `min: [0, 0, 0]`, `max: [5, 8, 5]`

Use for simple prompt-to-scene or add-object demos.

### `tpl_pond_small`

Type: `nature.pond`

Components:

- `water`: `water.surface`
- `edge`: `terrain.edge`

Default bounds: `min: [0, 0, 0]`, `max: [8, 1, 6]`

Use for sample-scene decoration and non-conflicting edit examples.

### `tpl_ground_patch`

Type: `terrain.ground_patch`

Components:

- `ground`: `terrain.ground`

Default bounds: `min: [0, 0, 0]`, `max: [24, 1, 24]`

Use as a simple base plane for the sample scene.

## Sample Scene Recommendation

The first sample project should include:

- One house object with semantic roof, walls, door, and windows components.
- One ground patch.
- Optional small tree or pond objects if time allows.
- Object/component versions so demo patches can include `expectedTargetVersion`.

## Do Not Build Yet

- Template editor.
- Template import/export.
- Cloud template library.
- Procedural template generation.
- Full asset browser behavior.

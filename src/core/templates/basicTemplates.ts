import { identityTransform, type Bounds, type Transform, type Vec3, type Voxel, type VoxelComponent, type VoxelObject } from "@/core/scene/sceneTypes";

function withTransform(transform?: Transform): Transform {
  return transform ?? identityTransform;
}

function voxel(voxelId: string, position: Vec3, materialId: string): Voxel {
  return { voxelId, position, materialId };
}

function boundsFromVoxels(voxels: Voxel[]): Bounds {
  if (voxels.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0] };
  }

  const xs = voxels.map((item) => item.position[0]);
  const ys = voxels.map((item) => item.position[1]);
  const zs = voxels.map((item) => item.position[2]);

  return {
    min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)],
    max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)],
  };
}

function component(componentId: string, name: string, type: string, voxels: Voxel[]): VoxelComponent {
  return {
    componentId,
    name,
    type,
    version: 1,
    bounds: boundsFromVoxels(voxels),
    voxels,
  };
}

export function createGroundPatchObject(options: { objectId?: string; name?: string; transform?: Transform } = {}): VoxelObject {
  const voxels: Voxel[] = [];

  for (let x = 0; x < 24; x += 1) {
    for (let z = 0; z < 24; z += 1) {
      voxels.push(voxel(`ground_${x}_${z}`, [x, 0, z], "mat_ground_grass"));
    }
  }

  return {
    objectId: options.objectId ?? "ground_1",
    name: options.name ?? "Ground Patch",
    type: "terrain.ground_patch",
    version: 1,
    transform: withTransform(options.transform),
    components: [component("ground_1_ground", "Ground", "terrain.ground", voxels)],
  };
}

export function createSimpleHouseObject(options: { objectId?: string; name?: string; transform?: Transform } = {}): VoxelObject {
  const objectId = options.objectId ?? "house_1";
  const walls: Voxel[] = [];
  const roof: Voxel[] = [];
  const door: Voxel[] = [];
  const windows: Voxel[] = [];

  for (let x = 0; x <= 6; x += 1) {
    for (let y = 1; y <= 4; y += 1) {
      for (let z = 0; z <= 5; z += 1) {
        const isShell = x === 0 || x === 6 || z === 0 || z === 5;
        if (isShell) {
          walls.push(voxel(`${objectId}_wall_${x}_${y}_${z}`, [x, y, z], "mat_wall_clay"));
        }
      }
    }
  }

  for (let y = 5; y <= 7; y += 1) {
    const inset = y - 5;
    for (let x = inset; x <= 6 - inset; x += 1) {
      for (let z = 0; z <= 5; z += 1) {
        roof.push(voxel(`${objectId}_roof_${x}_${y}_${z}`, [x, y, z], "mat_roof_red"));
      }
    }
  }

  for (let y = 1; y <= 3; y += 1) {
    door.push(voxel(`${objectId}_door_${y}`, [3, y, 0], "mat_wood_dark"));
  }

  windows.push(
    voxel(`${objectId}_window_front_left`, [1, 3, 0], "mat_window_glow"),
    voxel(`${objectId}_window_front_right`, [5, 3, 0], "mat_window_glow"),
    voxel(`${objectId}_window_side_left`, [0, 3, 3], "mat_window_glow"),
    voxel(`${objectId}_window_side_right`, [6, 3, 3], "mat_window_glow"),
  );

  return {
    objectId,
    name: options.name ?? "House 1",
    type: "building.house",
    version: 1,
    transform: withTransform(options.transform),
    components: [
      component("house_1_walls", "Walls", "wall.exterior", walls),
      component("house_1_roof", "Roof", "roof.gable", roof),
      component("house_1_door", "Door", "door.front", door),
      component("house_1_windows", "Windows", "window.set", windows),
    ],
  };
}

export function createSmallOakTreeObject(options: { objectId?: string; name?: string; transform?: Transform } = {}): VoxelObject {
  const objectId = options.objectId ?? "tree_1";
  const trunk = [1, 2, 3].map((y) => voxel(`${objectId}_trunk_${y}`, [2, y, 2], "mat_trunk_brown"));
  const leaves: Voxel[] = [];

  for (let x = 0; x <= 4; x += 1) {
    for (let y = 4; y <= 6; y += 1) {
      for (let z = 0; z <= 4; z += 1) {
        const distance = Math.abs(x - 2) + Math.abs(y - 5) + Math.abs(z - 2);
        if (distance <= 4) {
          leaves.push(voxel(`${objectId}_leaf_${x}_${y}_${z}`, [x, y, z], "mat_leaf_green"));
        }
      }
    }
  }

  return {
    objectId,
    name: options.name ?? "Small Oak Tree",
    type: "nature.tree",
    version: 1,
    transform: withTransform(options.transform),
    components: [
      component(`${objectId}_trunk`, "Trunk", "tree.trunk", trunk),
      component(`${objectId}_leaves`, "Leaves", "tree.canopy", leaves),
    ],
  };
}

export function createSmallPondObject(options: { objectId?: string; name?: string; transform?: Transform } = {}): VoxelObject {
  const objectId = options.objectId ?? "pond_1";
  const water: Voxel[] = [];
  const edge: Voxel[] = [];

  for (let x = 0; x <= 7; x += 1) {
    for (let z = 0; z <= 5; z += 1) {
      const isEdge = x === 0 || x === 7 || z === 0 || z === 5;
      const target = isEdge ? edge : water;
      target.push(voxel(`${objectId}_${isEdge ? "edge" : "water"}_${x}_${z}`, [x, 0, z], isEdge ? "mat_wall_stone" : "mat_water_blue"));
    }
  }

  return {
    objectId,
    name: options.name ?? "Small Pond",
    type: "nature.pond",
    version: 1,
    transform: withTransform(options.transform),
    components: [
      component(`${objectId}_water`, "Water", "water.surface", water),
      component(`${objectId}_edge`, "Edge", "terrain.edge", edge),
    ],
  };
}

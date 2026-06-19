export type Vec3 = [number, number, number];

export type Bounds = {
  min: Vec3;
  max: Vec3;
};

export type Transform = {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
};

export type Material = {
  materialId: string;
  name: string;
  color: string;
};

export type Voxel = {
  voxelId: string;
  position: Vec3;
  materialId: string;
};

export type VoxelComponent = {
  componentId: string;
  name: string;
  type: string;
  version: number;
  bounds: Bounds;
  voxels: Voxel[];
};

export type VoxelObject = {
  objectId: string;
  name: string;
  type: string;
  version: number;
  transform: Transform;
  components: VoxelComponent[];
};

export type VoxelScene = {
  sceneId: string;
  name: string;
  revision: number;
  world: {
    size: Vec3;
    unit: "voxel";
  };
  palette: Material[];
  objects: VoxelObject[];
};

export type SceneSelection =
  | { type: "none" }
  | { type: "scene" }
  | { type: "object"; objectId: string }
  | { type: "component"; objectId: string; componentId: string }
  | { type: "region"; min: Vec3; max: Vec3 }
  | { type: "voxel"; objectId: string; componentId: string; voxelId: string };

export const identityTransform: Transform = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
};

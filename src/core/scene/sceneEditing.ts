import type { TemplateId } from "@/core/templates/templateTypes";
import {
  createGroundPatchObject,
  createSimpleHouseObject,
  createSmallOakTreeObject,
  createSmallPondObject,
} from "@/core/templates/basicTemplates";
import type { Bounds, Transform, Vec3, Voxel, VoxelComponent, VoxelObject, VoxelScene } from "@/core/scene/sceneTypes";

type InsertTemplateOptions = {
  templateId: TemplateId;
  objectId?: string;
  name?: string;
  position?: Vec3;
};

type SceneEditResult = {
  scene: VoxelScene;
  object: VoxelObject | null;
};

type SceneVoxelEditResult = {
  scene: VoxelScene;
  voxelId: string | null;
};

const templateFactories = {
  tpl_ground_patch: createGroundPatchObject,
  tpl_house_simple: createSimpleHouseObject,
  tpl_pond_small: createSmallPondObject,
  tpl_tree_oak_small: createSmallOakTreeObject,
  // Temporary visual stand-in until the curved roof source asset exists.
  tpl_roof_japanese_curved: createSimpleHouseObject,
} satisfies Record<TemplateId, (options?: { objectId?: string; name?: string; transform?: Transform }) => VoxelObject>;

export function insertTemplateObject(scene: VoxelScene, options: InsertTemplateOptions): SceneEditResult {
  const objectId = options.objectId ?? createUniqueObjectId(scene, objectIdPrefix(options.templateId));
  const factory = templateFactories[options.templateId];
  const object = rewriteObjectIds(
    factory({
      objectId,
      name: options.name ?? templateName(options.templateId),
      transform: {
        position: options.position ?? nextInsertPosition(scene),
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    }),
    objectId,
  );

  return {
    object,
    scene: {
      ...scene,
      revision: scene.revision + 1,
      objects: [...scene.objects, object],
    },
  };
}

export function duplicateSceneObject(scene: VoxelScene, objectId: string): SceneEditResult {
  const source = scene.objects.find((object) => object.objectId === objectId);

  if (!source) {
    return { scene, object: null };
  }

  const duplicateId = createUniqueObjectId(scene, `${source.objectId}_copy`);
  const object = rewriteObjectIds(
    {
      ...source,
      name: `${source.name} Copy`,
      transform: {
        ...source.transform,
        position: addVec3(source.transform.position, [2, 0, 2]),
      },
      version: 1,
    },
    duplicateId,
  );

  return {
    object,
    scene: {
      ...scene,
      revision: scene.revision + 1,
      objects: [...scene.objects, object],
    },
  };
}

export function removeSceneObject(scene: VoxelScene, objectId: string): VoxelScene {
  if (!scene.objects.some((object) => object.objectId === objectId)) {
    return scene;
  }

  return {
    ...scene,
    revision: scene.revision + 1,
    objects: scene.objects.filter((object) => object.objectId !== objectId),
  };
}

export function moveSceneObject(scene: VoxelScene, objectId: string, offset: Vec3): VoxelScene {
  return transformSceneObject(scene, objectId, (transform) => ({
    ...transform,
    position: addVec3(transform.position, offset),
  }));
}

export function rotateSceneObject(scene: VoxelScene, objectId: string, rotation: Vec3): VoxelScene {
  return transformSceneObject(scene, objectId, (transform) => ({
    ...transform,
    rotation: addVec3(transform.rotation, rotation),
  }));
}

export function insertSceneVoxel(
  scene: VoxelScene,
  objectId: string,
  componentId: string,
  position: Vec3,
  materialId: string,
): SceneVoxelEditResult {
  if (!scene.palette.some((material) => material.materialId === materialId)) {
    return { scene, voxelId: null };
  }

  let insertedVoxelId: string | null = null;
  const nextScene = updateSceneComponent(scene, objectId, componentId, (component) => {
    if (component.voxels.some((voxel) => sameVec3(voxel.position, position))) {
      return component;
    }

    insertedVoxelId = createUniqueVoxelId(component, `${component.componentId}_voxel_${position.join("_")}`);
    const voxels = [
      ...component.voxels,
      {
        voxelId: insertedVoxelId,
        position,
        materialId,
      },
    ];

    return {
      ...component,
      bounds: getVoxelBounds(voxels),
      version: component.version + 1,
      voxels,
    };
  });

  return { scene: nextScene, voxelId: nextScene === scene ? null : insertedVoxelId };
}

export function moveSceneVoxel(
  scene: VoxelScene,
  objectId: string,
  componentId: string,
  voxelId: string,
  offset: Vec3,
): VoxelScene {
  return updateSceneComponent(scene, objectId, componentId, (component) => {
    const sourceVoxel = component.voxels.find((voxel) => voxel.voxelId === voxelId);

    if (!sourceVoxel) {
      return component;
    }

    const position = addVec3(sourceVoxel.position, offset);

    if (component.voxels.some((voxel) => voxel.voxelId !== voxelId && sameVec3(voxel.position, position))) {
      return component;
    }

    const voxels = component.voxels.map((voxel) =>
      voxel.voxelId === voxelId ? { ...voxel, position } : voxel
    );

    return {
      ...component,
      bounds: getVoxelBounds(voxels),
      version: component.version + 1,
      voxels,
    };
  });
}

export function recolorSceneVoxel(
  scene: VoxelScene,
  objectId: string,
  componentId: string,
  voxelId: string,
  materialId: string,
): VoxelScene {
  if (!scene.palette.some((material) => material.materialId === materialId)) {
    return scene;
  }

  return updateSceneComponent(scene, objectId, componentId, (component) => {
    let changed = false;
    const voxels = component.voxels.map((voxel) => {
      if (voxel.voxelId !== voxelId) {
        return voxel;
      }

      changed = true;
      return { ...voxel, materialId };
    });

    return changed ? { ...component, version: component.version + 1, voxels } : component;
  });
}

export function removeSceneVoxel(scene: VoxelScene, objectId: string, componentId: string, voxelId: string): VoxelScene {
  return updateSceneComponent(scene, objectId, componentId, (component) => {
    if (!component.voxels.some((voxel) => voxel.voxelId === voxelId)) {
      return component;
    }

    const voxels = component.voxels.filter((voxel) => voxel.voxelId !== voxelId);

    return {
      ...component,
      bounds: getVoxelBounds(voxels),
      version: component.version + 1,
      voxels,
    };
  });
}

export function recolorSceneObject(scene: VoxelScene, objectId: string, materialId: string): VoxelScene {
  return recolorScene(scene, objectId, undefined, materialId);
}

export function recolorSceneComponent(scene: VoxelScene, objectId: string, componentId: string, materialId: string): VoxelScene {
  return recolorScene(scene, objectId, componentId, materialId);
}

function recolorScene(scene: VoxelScene, objectId: string, componentId: string | undefined, materialId: string): VoxelScene {
  if (!scene.palette.some((material) => material.materialId === materialId)) {
    return scene;
  }

  let changed = false;
  const objects = scene.objects.map((object) => {
    if (object.objectId !== objectId) {
      return object;
    }

    const components = object.components.map((component) => {
      if (componentId && component.componentId !== componentId) {
        return component;
      }

      changed = true;
      return {
        ...component,
        version: component.version + 1,
        voxels: component.voxels.map((voxel) => ({ ...voxel, materialId })),
      };
    });

    return {
      ...object,
      components,
      version: changed ? object.version + 1 : object.version,
    };
  });

  return changed ? { ...scene, revision: scene.revision + 1, objects } : scene;
}

function transformSceneObject(scene: VoxelScene, objectId: string, updateTransform: (transform: Transform) => Transform): VoxelScene {
  let changed = false;
  const objects = scene.objects.map((object) => {
    if (object.objectId !== objectId) {
      return object;
    }

    changed = true;
    return {
      ...object,
      transform: updateTransform(object.transform),
      version: object.version + 1,
    };
  });

  return changed ? { ...scene, revision: scene.revision + 1, objects } : scene;
}

function updateSceneComponent(
  scene: VoxelScene,
  objectId: string,
  componentId: string,
  updateComponent: (component: VoxelComponent) => VoxelComponent,
): VoxelScene {
  let changed = false;
  const objects = scene.objects.map((object) => {
    if (object.objectId !== objectId) {
      return object;
    }

    let objectChanged = false;
    const components = object.components.map((component) => {
      if (component.componentId !== componentId) {
        return component;
      }

      const nextComponent = updateComponent(component);
      objectChanged = nextComponent !== component;
      return nextComponent;
    });

    if (!objectChanged) {
      return object;
    }

    changed = true;
    return {
      ...object,
      components,
      version: object.version + 1,
    };
  });

  return changed ? { ...scene, revision: scene.revision + 1, objects } : scene;
}

function rewriteObjectIds(object: VoxelObject, objectId: string): VoxelObject {
  return {
    ...object,
    objectId,
    components: object.components.map((component) => ({
      ...component,
      componentId: `${objectId}_${component.type.replaceAll(".", "_")}`,
      version: 1,
      voxels: component.voxels.map((voxel) => ({
        ...voxel,
        voxelId: `${objectId}_${voxel.voxelId}`,
      })),
    })),
  };
}

function createUniqueObjectId(scene: VoxelScene, baseId: string): string {
  const existingIds = new Set(scene.objects.map((object) => object.objectId));
  let candidate = baseId;
  let index = 2;

  while (existingIds.has(candidate)) {
    candidate = `${baseId}_${index}`;
    index += 1;
  }

  return candidate;
}

function createUniqueVoxelId(component: VoxelComponent, baseId: string): string {
  const existingIds = new Set(component.voxels.map((voxel) => voxel.voxelId));
  let candidate = baseId;
  let index = 2;

  while (existingIds.has(candidate)) {
    candidate = `${baseId}_${index}`;
    index += 1;
  }

  return candidate;
}

function getVoxelBounds(voxels: Voxel[]): Bounds {
  if (voxels.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0] };
  }

  const xs = voxels.map((voxel) => voxel.position[0]);
  const ys = voxels.map((voxel) => voxel.position[1]);
  const zs = voxels.map((voxel) => voxel.position[2]);

  return {
    min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)],
    max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)],
  };
}

function nextInsertPosition(scene: VoxelScene): Vec3 {
  const offset = scene.objects.length % 6;
  return [4 + offset * 3, 0, 4 + offset * 2];
}

function addVec3(left: Vec3, right: Vec3): Vec3 {
  return [left[0] + right[0], left[1] + right[1], left[2] + right[2]];
}

function sameVec3(left: Vec3, right: Vec3): boolean {
  return left[0] === right[0] && left[1] === right[1] && left[2] === right[2];
}

function objectIdPrefix(templateId: TemplateId): string {
  return templateId.replace(/^tpl_/, "");
}

function templateName(templateId: TemplateId): string {
  return {
    tpl_ground_patch: "Ground Patch",
    tpl_house_simple: "House",
    tpl_pond_small: "Pond",
    tpl_roof_japanese_curved: "Roof Study",
    tpl_tree_oak_small: "Oak Tree",
  }[templateId];
}

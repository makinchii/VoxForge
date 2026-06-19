import type { TemplateId } from "../templates/templateTypes.ts";
import {
  createGroundPatchObject,
  createSimpleHouseObject,
  createSmallOakTreeObject,
  createSmallPondObject,
} from "../templates/basicTemplates.ts";
import type { Bounds, Transform, Vec3, Voxel, VoxelComponent, VoxelObject, VoxelScene } from "./sceneTypes.ts";

type InsertTemplateOptions = {
  templateId: TemplateId;
  objectId?: string;
  name?: string;
  parentObjectId?: string | null;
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

type InsertEmptyObjectOptions = {
  name?: string;
  objectId?: string;
  parentObjectId?: string | null;
  position?: Vec3;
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
    options.parentObjectId ?? undefined,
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

export function insertEmptySceneObject(scene: VoxelScene, options: InsertEmptyObjectOptions = {}): SceneEditResult {
  const objectId = options.objectId ?? createUniqueObjectId(scene, "object");
  const object: VoxelObject = {
    objectId,
    parentObjectId: options.parentObjectId ?? undefined,
    name: options.name ?? objectNameFromId(objectId),
    type: "scene.object",
    version: 1,
    transform: {
      position: options.position ?? [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    components: [],
  };

  return {
    object,
    scene: {
      ...scene,
      revision: scene.revision + 1,
      objects: [...scene.objects, object],
    },
  };
}

export function renameSceneObject(scene: VoxelScene, objectId: string, name: string): VoxelScene {
  const nextName = name.trim();

  if (!nextName) {
    return scene;
  }

  let changed = false;
  const objects = scene.objects.map((object) => {
    if (object.objectId !== objectId || object.name === nextName) {
      return object;
    }

    changed = true;
    return { ...object, name: nextName, version: object.version + 1 };
  });

  return changed ? { ...scene, objects, revision: scene.revision + 1 } : scene;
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

  const removedObjectIds = getDescendantObjectIds(scene, objectId);
  removedObjectIds.add(objectId);

  return {
    ...scene,
    revision: scene.revision + 1,
    objects: scene.objects.filter((object) => !removedObjectIds.has(object.objectId)),
  };
}

export function reparentSceneObject(
  scene: VoxelScene,
  objectId: string,
  parentObjectId: string | null,
): VoxelScene {
  if (objectId === parentObjectId) {
    return scene;
  }

  const object = scene.objects.find((currentObject) => currentObject.objectId === objectId);

  if (!object) {
    return scene;
  }

  if (parentObjectId && !scene.objects.some((currentObject) => currentObject.objectId === parentObjectId)) {
    return scene;
  }

  if (parentObjectId && getDescendantObjectIds(scene, objectId).has(parentObjectId)) {
    return scene;
  }

  if ((object.parentObjectId ?? null) === parentObjectId) {
    return scene;
  }

  return {
    ...scene,
    revision: scene.revision + 1,
    objects: scene.objects.map((currentObject) => {
      if (currentObject.objectId !== objectId) {
        return currentObject;
      }

      const rootObject = { ...currentObject, version: currentObject.version + 1 };
      delete rootObject.parentObjectId;

      return parentObjectId
        ? { ...currentObject, parentObjectId, version: currentObject.version + 1 }
        : rootObject;
    }),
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

export function insertSceneVoxelInObject(
  scene: VoxelScene,
  objectId: string,
  position: Vec3,
  materialId: string,
): SceneVoxelEditResult {
  if (!scene.palette.some((material) => material.materialId === materialId)) {
    return { scene, voxelId: null };
  }

  const object = scene.objects.find((currentObject) => currentObject.objectId === objectId);

  if (!object) {
    return { scene, voxelId: null };
  }

  const componentId = object.components[0]?.componentId ?? `${object.objectId}_voxels`;
  let insertedVoxelId: string | null = null;
  let changed = false;
  const objects = scene.objects.map((currentObject) => {
    if (currentObject.objectId !== objectId) {
      return currentObject;
    }

    const component = currentObject.components[0] ?? createEmptyVoxelComponent(componentId);

    if (component.voxels.some((voxel) => sameVec3(voxel.position, position))) {
      return currentObject;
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
    const nextComponent: VoxelComponent = {
      ...component,
      bounds: getVoxelBounds(voxels),
      version: component.version + 1,
      voxels,
    };

    changed = true;
    return {
      ...currentObject,
      components: currentObject.components.length > 0
        ? currentObject.components.map((currentComponent, index) => index === 0 ? nextComponent : currentComponent)
        : [nextComponent],
      version: currentObject.version + 1,
    };
  });

  return changed
    ? { scene: { ...scene, objects, revision: scene.revision + 1 }, voxelId: insertedVoxelId }
    : { scene, voxelId: null };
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

function rewriteObjectIds(object: VoxelObject, objectId: string, parentObjectId?: string): VoxelObject {
  return {
    ...object,
    objectId,
    parentObjectId,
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

function getDescendantObjectIds(scene: VoxelScene, objectId: string): Set<string> {
  const descendants = new Set<string>();
  const pendingObjectIds = [objectId];

  while (pendingObjectIds.length > 0) {
    const currentObjectId = pendingObjectIds.pop();

    if (!currentObjectId) {
      continue;
    }

    for (const object of scene.objects) {
      if (object.parentObjectId !== currentObjectId || descendants.has(object.objectId)) {
        continue;
      }

      descendants.add(object.objectId);
      pendingObjectIds.push(object.objectId);
    }
  }

  return descendants;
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

function createEmptyVoxelComponent(componentId: string): VoxelComponent {
  return {
    componentId,
    name: "Voxels",
    type: "object.voxels",
    version: 0,
    bounds: { min: [0, 0, 0], max: [0, 0, 0] },
    voxels: [],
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

function objectNameFromId(objectId: string): string {
  const suffix = objectId.match(/_(\d+)$/)?.[1];
  return suffix ? `Object ${suffix}` : "Object";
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

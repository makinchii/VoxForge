import type { ThreeEvent } from "@react-three/fiber";

import { filterHiddenObjects, getMaterialColor } from "@/core/scene/sceneUtils";
import type { Bounds, Vec3, ViewportRenderMode, Voxel, VoxelObject, VoxelScene } from "@/core/scene/sceneTypes";

export type VoxelPointerHit = {
  objectId: string;
  componentId: string;
  voxelId: string;
  materialId: string;
  voxelPosition: Vec3;
  faceNormal: Vec3;
};

type VoxelRendererProps = {
  scene: VoxelScene;
  selectedObjectId?: string;
  selectedComponentId?: string;
  selectedVoxelId?: string;
  hiddenObjectIds?: string[];
  showBounds?: boolean;
  displayMode?: ViewportRenderMode;
  onVoxelPointerDown?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOver?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOut?: () => void;
  onObjectPointerDown?: (objectId: string) => void;
  onComponentPointerDown?: (objectId: string, componentId: string) => void;
};

export function VoxelRenderer({
  scene,
  selectedObjectId,
  selectedComponentId,
  selectedVoxelId,
  hiddenObjectIds = [],
  showBounds = false,
  displayMode = "lit",
  onVoxelPointerDown,
  onVoxelPointerOver,
  onVoxelPointerOut,
  onObjectPointerDown,
  onComponentPointerDown,
}: VoxelRendererProps) {
  const visibleScene = filterHiddenObjects(scene, hiddenObjectIds);

  return (
    <group>
      {visibleScene.objects.map((object) => {
        const objectSelected = object.objectId === selectedObjectId;
        const objectBounds = getObjectLocalBounds(object);

        return (
          <group key={object.objectId} position={object.transform.position} rotation={object.transform.rotation} scale={object.transform.scale}>
            {object.components.map((component) => {
              const componentSelected = objectSelected && component.componentId === selectedComponentId;
              const componentHighlighted = objectSelected && (!selectedComponentId || (componentSelected && !selectedVoxelId));

              return (
                <group key={component.componentId}>
                  {component.voxels.map((voxel) => (
                    <VoxelMesh
                      componentId={component.componentId}
                      componentHighlighted={componentHighlighted}
                      componentSelected={componentSelected}
                      displayMode={displayMode}
                      key={`${component.componentId}_${voxel.voxelId}`}
                      objectId={object.objectId}
                      onComponentPointerDown={onComponentPointerDown}
                      onObjectPointerDown={onObjectPointerDown}
                      onVoxelPointerDown={onVoxelPointerDown}
                      onVoxelPointerOut={onVoxelPointerOut}
                      onVoxelPointerOver={onVoxelPointerOver}
                      scene={scene}
                      selected={componentSelected && voxel.voxelId === selectedVoxelId}
                      voxel={voxel}
                    />
                  ))}
                  {showBounds ? <BoundsWireframe bounds={component.bounds} color={componentSelected ? "#38bdf8" : "#7f8ea3"} opacity={0.32} /> : null}
                </group>
              );
            })}
            {showBounds && objectBounds ? <BoundsWireframe bounds={objectBounds} color={objectSelected ? "#facc15" : "#a6b0c2"} opacity={0.48} /> : null}
          </group>
        );
      })}
    </group>
  );
}

function VoxelMesh({
  componentHighlighted,
  componentId,
  componentSelected,
  displayMode,
  objectId,
  onComponentPointerDown,
  onObjectPointerDown,
  onVoxelPointerDown,
  onVoxelPointerOut,
  onVoxelPointerOver,
  scene,
  selected,
  voxel,
}: {
  componentHighlighted: boolean;
  componentId: string;
  componentSelected: boolean;
  displayMode: ViewportRenderMode;
  objectId: string;
  onComponentPointerDown?: (objectId: string, componentId: string) => void;
  onObjectPointerDown?: (objectId: string) => void;
  onVoxelPointerDown?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOut?: () => void;
  onVoxelPointerOver?: (hit: VoxelPointerHit) => void;
  scene: VoxelScene;
  selected: boolean;
  voxel: Voxel;
}) {
  const highlighted = selected || componentHighlighted;
  const emissive = selected ? "#fb7185" : componentSelected ? "#38bdf8" : "#facc15";

  return (
    <mesh
      position={[voxel.position[0] + 0.5, voxel.position[1] + 0.5, voxel.position[2] + 0.5]}
      castShadow
      receiveShadow
      onPointerDown={createVoxelPointerHandler(
        objectId,
        componentId,
        voxel,
        onVoxelPointerDown,
        onObjectPointerDown,
        onComponentPointerDown,
      )}
      onPointerOut={onVoxelPointerOut ? createVoxelPointerOutHandler(onVoxelPointerOut) : undefined}
      onPointerOver={createVoxelPointerOverHandler(objectId, componentId, voxel, onVoxelPointerOver)}
    >
      <boxGeometry args={[1, 1, 1]} />
      {displayMode === "solid" ? (
        <meshBasicMaterial color={getMaterialColor(scene, voxel.materialId)} />
      ) : (
        <meshStandardMaterial
          color={getMaterialColor(scene, voxel.materialId)}
          emissive={highlighted ? emissive : "#000000"}
          emissiveIntensity={highlighted ? 0.26 : 0}
          roughness={displayMode === "studio" ? 0.6 : 0.72}
        />
      )}
    </mesh>
  );
}

function createVoxelPointerHandler(
  objectId: string,
  componentId: string,
  voxel: Voxel,
  onVoxelPointerDown?: (hit: VoxelPointerHit) => void,
  onObjectPointerDown?: (objectId: string) => void,
  onComponentPointerDown?: (objectId: string, componentId: string) => void,
) {
  if (!onVoxelPointerDown && !onObjectPointerDown && !onComponentPointerDown) {
    return undefined;
  }

  return (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onVoxelPointerDown?.({
      objectId,
      componentId,
      voxelId: voxel.voxelId,
      materialId: voxel.materialId,
      voxelPosition: voxel.position,
      faceNormal: getFaceNormal(event),
    });
    onObjectPointerDown?.(objectId);
    onComponentPointerDown?.(objectId, componentId);
  };
}

function createVoxelPointerOverHandler(
  objectId: string,
  componentId: string,
  voxel: Voxel,
  onVoxelPointerOver?: (hit: VoxelPointerHit) => void,
) {
  if (!onVoxelPointerOver) {
    return undefined;
  }

  return (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onVoxelPointerOver({
      objectId,
      componentId,
      voxelId: voxel.voxelId,
      materialId: voxel.materialId,
      voxelPosition: voxel.position,
      faceNormal: getFaceNormal(event),
    });
  };
}

function createVoxelPointerOutHandler(onVoxelPointerOut: () => void) {
  return (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onVoxelPointerOut();
  };
}

function getFaceNormal(event: ThreeEvent<PointerEvent>): Vec3 {
  const normal = event.face?.normal;

  if (!normal) {
    return [0, 1, 0];
  }

  return [Math.round(normal.x), Math.round(normal.y), Math.round(normal.z)];
}

function BoundsWireframe({ bounds, color, opacity }: { bounds: Bounds; color: string; opacity: number }) {
  const size: Vec3 = [bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1], bounds.max[2] - bounds.min[2]];
  const center: Vec3 = [bounds.min[0] + size[0] / 2, bounds.min[1] + size[1] / 2, bounds.min[2] + size[2] / 2];

  return (
    <mesh position={center} renderOrder={2}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} wireframe transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

function getObjectLocalBounds(object: VoxelObject): Bounds | null {
  const positions: Vec3[] = [];

  for (const component of object.components) {
    for (const voxel of component.voxels) {
      positions.push(voxel.position);
    }
  }

  return getVoxelBounds(positions);
}

function getVoxelBounds(positions: Vec3[]): Bounds | null {
  if (positions.length === 0) {
    return null;
  }

  const xs = positions.map((position) => position[0]);
  const ys = positions.map((position) => position[1]);
  const zs = positions.map((position) => position[2]);

  return {
    min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)],
    max: [Math.max(...xs) + 1, Math.max(...ys) + 1, Math.max(...zs) + 1],
  };
}

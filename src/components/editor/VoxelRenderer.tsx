import type { ThreeEvent } from "@react-three/fiber";
import { memo, useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute } from "three";

import { getMaterialColor } from "@/core/scene/sceneUtils";
import type { Vec3, ViewportRenderMode, Voxel, VoxelObject, VoxelScene } from "@/core/scene/sceneTypes";

export type VoxelPointerHit = {
  objectId: string;
  componentId: string;
  voxelId: string;
  materialId: string;
  voxelPosition: Vec3;
  faceNormal: Vec3;
};

export type VoxelHoverPreview = {
  color?: string;
  componentId: string;
  objectId: string;
  position?: Vec3;
  scope: "object" | "primitive" | "voxel";
  voxelId?: string;
};

type VoxelRendererProps = {
  scene: VoxelScene;
  hoverPreview?: VoxelHoverPreview;
  hiddenObjectIds?: string[];
  showBounds?: boolean;
  displayMode?: ViewportRenderMode;
  onVoxelPointerDown?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOver?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOut?: () => void;
  onObjectPointerDown?: (objectId: string) => void;
  onComponentPointerDown?: (objectId: string, componentId: string) => void;
};

type RenderObjectNode = {
  children: RenderObjectNode[];
  object: VoxelObject;
};

export function VoxelRenderer({
  scene,
  hoverPreview,
  hiddenObjectIds = [],
  showBounds = false,
  displayMode = "lit",
  onVoxelPointerDown,
  onVoxelPointerOver,
  onVoxelPointerOut,
  onObjectPointerDown,
  onComponentPointerDown,
}: VoxelRendererProps) {
  const objectTree = useMemo(() => buildObjectTree(scene), [scene]);
  const hiddenObjects = useMemo(() => new Set(hiddenObjectIds), [hiddenObjectIds]);

  return (
    <group>
      {objectTree.map((node) => (
        <ObjectRenderNode
          displayMode={displayMode}
          hiddenObjects={hiddenObjects}
          hoverPreview={hoverPreview}
          key={node.object.objectId}
          node={node}
          onComponentPointerDown={onComponentPointerDown}
          onObjectPointerDown={onObjectPointerDown}
          onVoxelPointerDown={onVoxelPointerDown}
          onVoxelPointerOut={onVoxelPointerOut}
          onVoxelPointerOver={onVoxelPointerOver}
          scene={scene}
          showBounds={showBounds}
        />
      ))}
    </group>
  );
}

function ObjectRenderNode({
  displayMode,
  hiddenObjects,
  hoverPreview,
  node,
  onComponentPointerDown,
  onObjectPointerDown,
  onVoxelPointerDown,
  onVoxelPointerOut,
  onVoxelPointerOver,
  scene,
  showBounds,
}: {
  displayMode: ViewportRenderMode;
  hiddenObjects: Set<string>;
  hoverPreview?: VoxelHoverPreview;
  node: RenderObjectNode;
  onComponentPointerDown?: (objectId: string, componentId: string) => void;
  onObjectPointerDown?: (objectId: string) => void;
  onVoxelPointerDown?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOut?: () => void;
  onVoxelPointerOver?: (hit: VoxelPointerHit) => void;
  scene: VoxelScene;
  showBounds: boolean;
}) {
  const { object } = node;

  if (hiddenObjects.has(object.objectId)) {
    return null;
  }

  const objectPreviewed = hoverPreview?.objectId === object.objectId;

  return (
    <group position={object.transform.position} rotation={object.transform.rotation} scale={object.transform.scale}>
      {object.components.map((component) => {
        const componentPreviewed = objectPreviewed && hoverPreview?.componentId === component.componentId;

        return (
          <group key={component.componentId}>
            {component.voxels.map((voxel) => (
              <VoxelMesh
                componentId={component.componentId}
                displayMode={displayMode}
                highlighted={isVoxelPreviewed(hoverPreview, object.objectId, component.componentId, voxel.voxelId)}
                key={`${component.componentId}_${voxel.voxelId}`}
                objectId={object.objectId}
                onComponentPointerDown={onComponentPointerDown}
                onObjectPointerDown={onObjectPointerDown}
                onVoxelPointerDown={onVoxelPointerDown}
                onVoxelPointerOut={onVoxelPointerOut}
                onVoxelPointerOver={onVoxelPointerOver}
                previewColor={hoverPreview?.color}
                scene={scene}
                voxel={voxel}
              />
            ))}
            {hoverPreview?.scope === "primitive" && componentPreviewed && hoverPreview.position ? (
              <PrimitivePreview color={hoverPreview.color ?? "#ffffff"} position={hoverPreview.position} />
            ) : null}
            {showBounds ? (
              <VoxelBoundaryLines color={componentPreviewed ? "#facc15" : "#cbd5e1"} voxels={component.voxels} />
            ) : null}
          </group>
        );
      })}
      {node.children.map((childNode) => (
        <ObjectRenderNode
          displayMode={displayMode}
          hiddenObjects={hiddenObjects}
          hoverPreview={hoverPreview}
          key={childNode.object.objectId}
          node={childNode}
          onComponentPointerDown={onComponentPointerDown}
          onObjectPointerDown={onObjectPointerDown}
          onVoxelPointerDown={onVoxelPointerDown}
          onVoxelPointerOut={onVoxelPointerOut}
          onVoxelPointerOver={onVoxelPointerOver}
          scene={scene}
          showBounds={showBounds}
        />
      ))}
    </group>
  );
}

function buildObjectTree(scene: VoxelScene): RenderObjectNode[] {
  const nodes = new Map<string, RenderObjectNode>(
    scene.objects.map((object) => [object.objectId, { children: [], object }])
  );
  const roots: RenderObjectNode[] = [];

  for (const object of scene.objects) {
    const node = nodes.get(object.objectId);

    if (!node) {
      continue;
    }

    const parentNode = object.parentObjectId ? nodes.get(object.parentObjectId) : undefined;

    if (parentNode && parentNode.object.objectId !== object.objectId) {
      parentNode.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function VoxelMesh({
  componentId,
  displayMode,
  highlighted,
  objectId,
  onComponentPointerDown,
  onObjectPointerDown,
  onVoxelPointerDown,
  onVoxelPointerOut,
  onVoxelPointerOver,
  previewColor,
  scene,
  voxel,
}: {
  componentId: string;
  displayMode: ViewportRenderMode;
  highlighted: boolean;
  objectId: string;
  onComponentPointerDown?: (objectId: string, componentId: string) => void;
  onObjectPointerDown?: (objectId: string) => void;
  onVoxelPointerDown?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOut?: () => void;
  onVoxelPointerOver?: (hit: VoxelPointerHit) => void;
  previewColor?: string;
  scene: VoxelScene;
  voxel: Voxel;
}) {
  const emissive = previewColor ?? "#facc15";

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

function PrimitivePreview({ color, position }: { color: string; position: Vec3 }) {
  return (
    <mesh position={[position[0] + 0.5, position[1] + 0.5, position[2] + 0.5]} renderOrder={3}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} transparent opacity={0.42} roughness={0.72} depthWrite={false} />
    </mesh>
  );
}

function isVoxelPreviewed(
  preview: VoxelHoverPreview | undefined,
  objectId: string,
  componentId: string,
  voxelId: string,
): boolean {
  if (!preview || preview.objectId !== objectId) {
    return false;
  }

  if (preview.scope === "object") {
    return true;
  }

  if (preview.scope === "voxel") {
    return preview.componentId === componentId && preview.voxelId === voxelId;
  }

  return false;
}

const VoxelBoundaryLines = memo(function VoxelBoundaryLines({ color, voxels }: { color: string; voxels: Voxel[] }) {
  const geometry = useMemo(() => createVoxelBoundaryGeometry(voxels), [voxels]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  if (voxels.length === 0) {
    return null;
  }

  return (
    <lineSegments renderOrder={2}>
      <primitive attach="geometry" object={geometry} />
      <lineBasicMaterial color={color} depthWrite={false} transparent opacity={0.78} />
    </lineSegments>
  );
});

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

function createVoxelBoundaryGeometry(voxels: Voxel[]): BufferGeometry {
  const occupiedPositions = new Set(voxels.map((voxel) => getPositionKey(voxel.position)));
  const lineKeys = new Set<string>();
  const positions: number[] = [];

  for (const voxel of voxels) {
    const [x, y, z] = voxel.position;

    for (const face of voxelFaces) {
      const neighbor: Vec3 = [x + face.normal[0], y + face.normal[1], z + face.normal[2]];

      if (occupiedPositions.has(getPositionKey(neighbor))) {
        continue;
      }

      for (const edge of face.edges) {
        const start: Vec3 = [x + edge[0][0], y + edge[0][1], z + edge[0][2]];
        const end: Vec3 = [x + edge[1][0], y + edge[1][1], z + edge[1][2]];
        const lineKey = getLineKey(start, end);

        if (lineKeys.has(lineKey)) {
          continue;
        }

        lineKeys.add(lineKey);
        positions.push(start[0], start[1], start[2], end[0], end[1], end[2]);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  return geometry;
}

function getPositionKey(position: Vec3): string {
  return `${position[0]},${position[1]},${position[2]}`;
}

function getLineKey(start: Vec3, end: Vec3): string {
  const startKey = getPositionKey(start);
  const endKey = getPositionKey(end);

  return startKey < endKey ? `${startKey}|${endKey}` : `${endKey}|${startKey}`;
}

const voxelFaces: Array<{ normal: Vec3; edges: Array<[Vec3, Vec3]> }> = [
  {
    normal: [1, 0, 0],
    edges: [
      [[1, 0, 0], [1, 1, 0]],
      [[1, 1, 0], [1, 1, 1]],
      [[1, 1, 1], [1, 0, 1]],
      [[1, 0, 1], [1, 0, 0]],
    ],
  },
  {
    normal: [-1, 0, 0],
    edges: [
      [[0, 0, 0], [0, 0, 1]],
      [[0, 0, 1], [0, 1, 1]],
      [[0, 1, 1], [0, 1, 0]],
      [[0, 1, 0], [0, 0, 0]],
    ],
  },
  {
    normal: [0, 1, 0],
    edges: [
      [[0, 1, 0], [0, 1, 1]],
      [[0, 1, 1], [1, 1, 1]],
      [[1, 1, 1], [1, 1, 0]],
      [[1, 1, 0], [0, 1, 0]],
    ],
  },
  {
    normal: [0, -1, 0],
    edges: [
      [[0, 0, 0], [1, 0, 0]],
      [[1, 0, 0], [1, 0, 1]],
      [[1, 0, 1], [0, 0, 1]],
      [[0, 0, 1], [0, 0, 0]],
    ],
  },
  {
    normal: [0, 0, 1],
    edges: [
      [[0, 0, 1], [1, 0, 1]],
      [[1, 0, 1], [1, 1, 1]],
      [[1, 1, 1], [0, 1, 1]],
      [[0, 1, 1], [0, 0, 1]],
    ],
  },
  {
    normal: [0, 0, -1],
    edges: [
      [[0, 0, 0], [0, 1, 0]],
      [[0, 1, 0], [1, 1, 0]],
      [[1, 1, 0], [1, 0, 0]],
      [[1, 0, 0], [0, 0, 0]],
    ],
  },
];

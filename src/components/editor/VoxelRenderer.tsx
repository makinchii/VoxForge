import { getMaterialColor } from "@/core/scene/sceneUtils";
import type { VoxelScene } from "@/core/scene/sceneTypes";

type VoxelRendererProps = {
  scene: VoxelScene;
};

export function VoxelRenderer({ scene }: VoxelRendererProps) {
  return (
    <group>
      {scene.objects.map((object) => (
        <group
          key={object.objectId}
          position={object.transform.position}
          rotation={object.transform.rotation}
          scale={object.transform.scale}
        >
          {object.components.map((component) => (
            <group key={component.componentId}>
              {component.voxels.map((voxel) => (
                <mesh
                  key={`${component.componentId}_${voxel.voxelId}`}
                  position={[voxel.position[0] + 0.5, voxel.position[1] + 0.5, voxel.position[2] + 0.5]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.96, 0.96, 0.96]} />
                  <meshStandardMaterial color={getMaterialColor(scene, voxel.materialId)} roughness={0.72} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

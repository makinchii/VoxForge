import type { Vec3 } from "@/core/scene/sceneTypes";

type GridFloorProps = {
  worldSize?: Vec3;
};

export function GridFloor({ worldSize = [32, 16, 32] }: GridFloorProps) {
  const [width, , depth] = worldSize;
  const gridSize = Math.max(width, depth);
  const centerX = width / 2;
  const centerZ = depth / 2;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[centerX, -0.03, centerZ]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#15191d" roughness={0.95} metalness={0} />
      </mesh>
      <gridHelper args={[gridSize, gridSize, "#3a4652", "#242c34"]} position={[centerX, 0.01, centerZ]} />
      <mesh position={[centerX, 0.04, 0]}>
        <boxGeometry args={[width, 0.04, 0.08]} />
        <meshBasicMaterial color="#b14b4b" />
      </mesh>
      <mesh position={[0, 0.05, centerZ]}>
        <boxGeometry args={[0.08, 0.04, depth]} />
        <meshBasicMaterial color="#4b79b1" />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[0.36, 0.24, 0.36]} />
        <meshBasicMaterial color="#f2d16b" />
      </mesh>
    </group>
  );
}

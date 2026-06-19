export function GridFloor() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, -0.03, 12]} receiveShadow>
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial color="#15191d" roughness={0.95} metalness={0} />
      </mesh>
      <gridHelper args={[32, 32, "#3a4652", "#242c34"]} position={[12, 0.01, 12]} />
    </group>
  );
}

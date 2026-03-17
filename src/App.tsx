import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, ContactShadows, RoundedBox, CubeCamera } from '@react-three/drei';
import { useControls } from 'leva';
import { Suspense, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';

function RayTracingScene() {
  const group1Ref = useRef<THREE.Group>(null);
  const group2Ref = useRef<THREE.Group>(null);
  const group3Ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Reduced speed (0.5 instead of 1.5) and amplitude (0.2 instead of 0.4) for gentler levitation
    if (group1Ref.current) group1Ref.current.position.y = 1 + Math.sin(t * 0.5) * 0.2;
    if (group2Ref.current) group2Ref.current.position.y = 1 + Math.sin(t * 0.5 + 2) * 0.2;
    if (group3Ref.current) group3Ref.current.position.y = 1 + Math.sin(t * 0.5 + 4) * 0.2;
  });

  const sphere1 = useControls('Sphere 1 (Left)', {
    roughness: { value: 0.0, min: 0, max: 1, step: 0.01 },
    metalness: { value: 1, min: 0, max: 1, step: 0.01 },
    clearcoat: { value: 1.0, min: 0, max: 1, step: 0.01 },
    color: '#ff4040',
  });
  
  const sphere2 = useControls('Sphere 2 (Center)', {
    roughness: { value: 0.0, min: 0, max: 1, step: 0.01 },
    metalness: { value: 1, min: 0, max: 1, step: 0.01 },
    clearcoat: { value: 1.0, min: 0, max: 1, step: 0.01 },
    color: '#40ff40',
  });
  
  const sphere3 = useControls('Sphere 3 (Right)', {
    roughness: { value: 0.0, min: 0, max: 1, step: 0.01 },
    metalness: { value: 1, min: 0, max: 1, step: 0.01 },
    clearcoat: { value: 1.0, min: 0, max: 1, step: 0.01 },
    color: '#4040ff',
  });

  const global = useControls('Global Settings', {
    envMapIntensity: { value: 1.5, min: 0, max: 5, step: 0.1 },
    backgroundBlur: { value: 0.02, min: 0, max: 1, step: 0.01 },
  });

  return (
    <>
      <Environment 
        files="https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/royal_esplanade_1k.hdr" 
        background 
        blur={global.backgroundBlur} 
      />
      
      <ambientLight intensity={0.2} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} />
      
      <group ref={group1Ref} position={[-2.5, 1, 0]}>
        <CubeCamera resolution={256} frames={Infinity}>
          {(texture) => (
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[1, 64, 64]} />
              <meshPhysicalMaterial {...sphere1} envMap={texture} envMapIntensity={global.envMapIntensity} />
            </mesh>
          )}
        </CubeCamera>
      </group>
      
      <group ref={group2Ref} position={[0, 1, 0]}>
        <CubeCamera resolution={256} frames={Infinity}>
          {(texture) => (
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[1, 64, 64]} />
              <meshPhysicalMaterial {...sphere2} envMap={texture} envMapIntensity={global.envMapIntensity} />
            </mesh>
          )}
        </CubeCamera>
      </group>

      <group ref={group3Ref} position={[2.5, 1, 0]}>
        <CubeCamera resolution={256} frames={Infinity}>
          {(texture) => (
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[1, 64, 64]} />
              <meshPhysicalMaterial {...sphere3} envMap={texture} envMapIntensity={global.envMapIntensity} />
            </mesh>
          )}
        </CubeCamera>
      </group>
      
      <OrbitControls
        target={[0, 1, 0]}
        autoRotate
        autoRotateSpeed={0.5}
        enablePan={false}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2 + 0.1}
        minDistance={4}
        maxDistance={15}
      />
    </>
  );
}

function UFrame({ z }: { z: number }) {
  const tubeGeometry = useMemo(() => {
    class CustomPath extends THREE.CurvePath<THREE.Vector3> {
      constructor() {
        super();
        const radius = 0.5;
        const width = 3.5;
        const height = 4.5;
        const baseY = -1.5;

        this.add(new THREE.LineCurve3(new THREE.Vector3(-width - radius, baseY, z), new THREE.Vector3(-width - radius, height - radius, z)));
        this.add(new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-width - radius, height - radius, z),
          new THREE.Vector3(-width - radius, height, z),
          new THREE.Vector3(-width, height, z)
        ));
        this.add(new THREE.LineCurve3(new THREE.Vector3(-width, height, z), new THREE.Vector3(width, height, z)));
        this.add(new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(width, height, z),
          new THREE.Vector3(width + radius, height, z),
          new THREE.Vector3(width + radius, height - radius, z)
        ));
        this.add(new THREE.LineCurve3(new THREE.Vector3(width + radius, height - radius, z), new THREE.Vector3(width + radius, baseY, z)));
      }
    }
    return new THREE.TubeGeometry(new CustomPath(), 128, 0.15, 16, false);
  }, [z]);

  return (
    <mesh geometry={tubeGeometry} castShadow>
      <meshPhysicalMaterial color="#ffffff" metalness={1} roughness={0.05} clearcoat={1} />
    </mesh>
  );
}

function CradleBalls({ count, speed }: { count: number, speed: number }) {
  const ballsRef = useRef<(THREE.Group | null)[]>([]);
  const timeRef = useRef(0);
  
  const N = 5;
  const R = 0.5;
  const maxAngle = Math.PI / 4;
  
  useFrame((_, delta) => {
    // Accumulate time to prevent jumping when speed changes
    timeRef.current += delta * speed;
    const t = timeRef.current;
    
    // A single continuous cosine wave represents the momentum of the system
    const angle = -maxAngle * Math.cos(t * Math.PI * 2);
    
    // Split the wave into left and right components for perfect elastic collision
    const thetaL = Math.min(0, angle);
    const thetaR = Math.max(0, angle);
    
    ballsRef.current.forEach((ball, i) => {
      if (!ball) return;
      let a = 0;
      if (i < count) a += thetaL;
      if (i >= N - count) a += thetaR;
      
      ball.rotation.z = a;
    });
  });

  const stringLength = Math.sqrt(4.0 * 4.0 + 1.5 * 1.5);
  const stringAngle = Math.atan2(1.5, 4.0);

  return (
    <group position={[0, 0, 0]}>
      {Array.from({ length: N }).map((_, i) => (
        <group 
          key={i} 
          position={[(i - 2) * (R * 2.0), 4.5, 0]} 
          ref={el => ballsRef.current[i] = el}
        >
          {/* Back String */}
          <mesh position={[0, -2.0, -0.75]} rotation={[-stringAngle, 0, 0]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, stringLength]} />
            <meshStandardMaterial color="#dddddd" roughness={0.8} />
          </mesh>
          {/* Front String */}
          <mesh position={[0, -2.0, 0.75]} rotation={[stringAngle, 0, 0]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, stringLength]} />
            <meshStandardMaterial color="#dddddd" roughness={0.8} />
          </mesh>
          
          {/* Cylinder on top of ball */}
          <mesh position={[0, -3.95, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.1]} />
            <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.1} />
          </mesh>

          {/* The ball */}
          <group position={[0, -4.5, 0]}>
            <CubeCamera resolution={128} frames={Infinity}>
              {(texture) => (
                <mesh castShadow receiveShadow>
                  <sphereGeometry args={[R, 64, 64]} />
                  <meshPhysicalMaterial 
                    color="#ffffff" 
                    metalness={1} 
                    roughness={0} 
                    clearcoat={1}
                    envMap={texture}
                    envMapIntensity={2}
                  />
                </mesh>
              )}
            </CubeCamera>
          </group>
        </group>
      ))}
    </group>
  );
}

function CradleFrame() {
  return (
    <group position={[0, 0, 0]}>
      <UFrame z={-1.5} />
      <UFrame z={1.5} />
      
      {/* Base */}
      <RoundedBox args={[9, 0.5, 5]} position={[0, -1.75, 0]} radius={0.1} smoothness={4} receiveShadow castShadow>
        <meshStandardMaterial color="#111111" roughness={0.3} metalness={0.2} />
      </RoundedBox>
    </group>
  );
}

function NewtonsCradleScene() {
  const { count, speed, backgroundBlur } = useControls('Newton\'s Cradle', {
    count: { value: 1, min: 1, max: 5, step: 1, label: 'Balls to Move' },
    speed: { value: 1.0, min: 0.2, max: 3, step: 0.1, label: 'Speed' },
    backgroundBlur: { value: 0.05, min: 0, max: 1, step: 0.01, label: 'Background Blur' },
  });

  return (
    <>
      <Environment 
        files="https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/royal_esplanade_1k.hdr" 
        background 
        blur={backgroundBlur} 
      />
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
      
      <CradleFrame />
      <CradleBalls count={count} speed={speed} />
      
      <ContactShadows
        position={[0, -1.5, 0]}
        opacity={0.8}
        scale={15}
        blur={2}
        far={10}
        resolution={512}
        color="#000000"
      />
      
      <OrbitControls
        target={[0, 0, 0]}
        autoRotate={false}
        enablePan={true}
        minPolarAngle={0}
        maxPolarAngle={Math.PI / 2}
        minDistance={4}
        maxDistance={20}
      />
    </>
  );
}

export default function App() {
  const [tab, setTab] = useState<'raytracing' | 'newtons'>('raytracing');

  return (
    <div className="w-full h-screen bg-zinc-900 relative">
      <Canvas camera={{ position: [0, 2, 8], fov: 45 }} shadows>
        <color attach="background" args={['#1a1a1a']} />
        <Suspense fallback={null}>
          {tab === 'raytracing' ? <RayTracingScene /> : <NewtonsCradleScene />}
        </Suspense>
      </Canvas>
      
      <div className="absolute top-6 left-6 z-10 flex flex-col gap-6">
        <div>
          <h1 className="text-white text-3xl font-bold font-sans drop-shadow-lg tracking-tight">
            {tab === 'raytracing' ? 'Ray Tracing Simulation' : 'Newton\'s Cradle'}
          </h1>
          <p className="text-zinc-300 text-sm mt-2 max-w-md drop-shadow-md leading-relaxed">
            {tab === 'raytracing' 
              ? 'Three levitating metallic spheres reflecting a shopping mall environment. Each sphere has its own material settings.'
              : 'A mathematical simulation of a Newton\'s Cradle. Select the number of balls to lift.'}
          </p>
        </div>
        
        <div className="flex gap-2 bg-black/40 p-1 rounded-lg backdrop-blur-md w-fit border border-white/10">
          <button 
            onClick={() => setTab('raytracing')} 
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'raytracing' ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/10'}`}
          >
            Ray Tracing
          </button>
          <button 
            onClick={() => setTab('newtons')} 
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'newtons' ? 'bg-white text-black shadow-sm' : 'text-white hover:bg-white/10'}`}
          >
            Newton's Cradle
          </button>
        </div>
      </div>
    </div>
  );
}

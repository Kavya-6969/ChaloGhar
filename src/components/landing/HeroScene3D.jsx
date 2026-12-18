import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * GharChalo hero centerpiece — black monochrome edition.
 * A matte obsidian futuristic car sits on a rotating turntable printed with
 * "GHARCHALO". Both gullwing doors are hinged to page scroll progress, passed
 * in through `openRef` (0 = closed, 1 = fully open), and the interior seat
 * markers glow white through the opening cabin.
 */

const TAU = Math.PI * 2;

const BODY_MAT = {
  color: "#101013",
  metalness: 0.9,
  roughness: 0.38,
  clearcoat: 0.55,
  clearcoatRoughness: 0.22,
  envMapIntensity: 1.1,
};

const GLASS_MAT = {
  color: "#0A0A0D",
  metalness: 0.7,
  roughness: 0.08,
  transparent: true,
  opacity: 0.88,
  clearcoat: 1,
  clearcoatRoughness: 0.06,
  envMapIntensity: 1.6,
};

const SEAT_MAT = { color: "#1C1C21", roughness: 0.74, metalness: 0.12 };

const SILVER = "#C9C9D1";

/* ------------------------------ geometry helpers ------------------------- */

function makeBodyGeometry() {
  const shape = new THREE.Shape();
  const pts = [
    [-1.96, 0.3],
    [-2.02, 0.56],
    [-1.86, 0.72],
    [-1.2, 0.78],
    [0.9, 0.72],
    [1.62, 0.6],
    [2.0, 0.46],
    [2.02, 0.28],
    [1.86, 0.2],
    [-1.8, 0.2],
  ];
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.1,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 4,
    steps: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.55);
  geo.computeVertexNormals();
  return geo;
}

function makeDoorGeometry() {
  const shape = new THREE.Shape();
  const pts = [
    [0.46, 0.42],
    [0.36, 0.66],
    [0.3, 0.99],
    [-0.48, 0.99],
    [-0.6, 0.68],
    [-0.68, 0.42],
  ];
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 4,
  });
  geo.translate(0, 0, -0.025);
  geo.computeVertexNormals();
  return geo;
}

function makeDoorWindowGeometry() {
  const shape = new THREE.Shape();
  const pts = [
    [0.33, 0.69],
    [0.268, 0.955],
    [-0.44, 0.955],
    [-0.552, 0.69],
  ];
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function makeGlowMaterial(opacity) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uColor: { value: new THREE.Color("#FFFFFF") },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float d = length((vUv - 0.5) * 2.0);
        float a = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(uColor, a * a * uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
}

function makeRimTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 2048, 128);
  ctx.fillStyle = "#E6E6EA";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "10px";
  ctx.font =
    "600 60px 'Space Grotesk Variable', 'Space Grotesk', Arial, sans-serif";

  for (let i = 0; i < 4; i++) {
    const x = i * 512 + 42;
    ctx.fillText("GHARCHALO", x, 68);
    ctx.fillRect(x + 438, 34, 8, 68);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* --------------------------------- scene --------------------------------- */

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    let renderTarget;
    let envScene;
    try {
      const pmrem = new THREE.PMREMGenerator(gl);
      envScene = new RoomEnvironment();
      renderTarget = pmrem.fromScene(envScene, 0.04);
      scene.environment = renderTarget.texture;
      scene.environmentIntensity = 0.45;
      pmrem.dispose();
    } catch {
      // Lights still carry the scene if the environment fails.
    }
    return () => {
      scene.environment = null;
      renderTarget?.dispose();
      envScene?.dispose?.();
    };
  }, [gl, scene]);

  return null;
}

function CameraRig({ openRef }) {
  const { camera, size } = useThree();
  const base = useRef(new THREE.Vector3(0, 2.4, 9.2));
  const look = useMemo(() => new THREE.Vector3(0, 0.55, 0), []);

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const tan = Math.tan(THREE.MathUtils.degToRad(14));
    const distW = 3.2 / (tan * aspect);
    const distH = 2.35 / tan;
    const dist = THREE.MathUtils.clamp(Math.max(distW, distH), 7.6, 19);
    const dir = new THREE.Vector3(0, 0.33, 1).normalize();
    base.current.copy(dir.multiplyScalar(dist));
    camera.position.copy(base.current);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }, [camera, size, look]);

  useFrame(() => {
    const o = openRef?.current ?? 0;
    camera.position.y = THREE.MathUtils.lerp(
      camera.position.y,
      base.current.y + o * 0.4,
      0.08,
    );
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, 0, 0.1);
    camera.position.z = base.current.z;
    camera.lookAt(look);
  });

  return null;
}

function Turntable({ reduceMotion, textTex, glowMat }) {
  const rim = useRef(null);

  const ticks = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * TAU;
        return {
          x: Math.cos(a) * 2.56,
          z: Math.sin(a) * 2.56,
          rot: -a,
          len: i % 5 === 0 ? 0.16 : 0.08,
        };
      }),
    [],
  );

  useFrame((_, dt) => {
    if (rim.current && !reduceMotion) rim.current.rotation.y -= dt * 0.16;
  });

  return (
    <group>
      {/* Matte obsidian pedestal disc */}
      <mesh position={[0, -0.03, 0]}>
        <cylinderGeometry args={[2.75, 2.75, 0.18, 128]} />
        <meshStandardMaterial
          color="#131316"
          metalness={0.88}
          roughness={0.34}
          envMapIntensity={0.9}
        />
      </mesh>

      {/* Silver top rim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.058, 0]}>
        <ringGeometry args={[2.735, 2.775, 128]} />
        <meshStandardMaterial
          color={SILVER}
          metalness={1}
          roughness={0.3}
          envMapIntensity={1.2}
        />
      </mesh>

      {/* Bright white underglow */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.063, 0]}
        material={glowMat}
      >
        <planeGeometry args={[4.6, 4.6]} />
      </mesh>

      {/* Technical rings + crosshair on the deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.062, 0]}>
        <ringGeometry args={[2.25, 2.272, 128]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.32}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.062, 0]}>
        <ringGeometry args={[1.55, 1.563, 128]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.063, 0]}>
        <boxGeometry args={[5.1, 0.004, 0.012]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.14}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.063, 0]}>
        <boxGeometry args={[0.012, 0.004, 5.1]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.14}
          toneMapped={false}
        />
      </mesh>

      {/* Rotating rim band with GHARCHALO lettering + ticks */}
      <group ref={rim}>
        <mesh position={[0, -0.03, 0]}>
          <cylinderGeometry args={[2.766, 2.766, 0.15, 128, 1, true]} />
          <meshBasicMaterial
            map={textTex}
            transparent
            opacity={0.92}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.064, 0]}>
          <ringGeometry args={[2.66, 2.7, 128]} />
          <meshBasicMaterial
            color="#FFFFFF"
            transparent
            opacity={0.45}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        {ticks.map((tick, i) => (
          <mesh
            key={i}
            position={[tick.x, 0.066, tick.z]}
            rotation={[0, tick.rot, 0]}
          >
            <boxGeometry args={[tick.len, 0.004, 0.02]} />
            <meshBasicMaterial
              color="#FFFFFF"
              transparent
              opacity={0.42}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Dust({ reduceMotion }) {
  const ref = useRef(null);
  const geo = useMemo(() => {
    const count = 110;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const r = 1.6 + Math.random() * 1.9;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = 0.4 + Math.random() * 2.3;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  useFrame((_, dt) => {
    if (ref.current && !reduceMotion) ref.current.rotation.y += dt * 0.03;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        color="#FFFFFF"
        size={0.028}
        sizeAttenuation
        transparent
        opacity={0.45}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

function Wheels() {
  const positions = [
    [1.28, 0.62],
    [1.28, -0.62],
    [-1.28, 0.62],
    [-1.28, -0.62],
  ];

  return (
    <>
      {positions.map(([x, z], i) => {
        const side = Math.sign(z);
        return (
          <group key={i} position={[x, 0.4, z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.4, 0.4, 0.26, 40]} />
              <meshStandardMaterial
                color="#070709"
                roughness={0.85}
                metalness={0.3}
              />
            </mesh>
            {/* Brushed silver rim */}
            <group position={[0, 0, side * 0.136]}>
              <mesh>
                <torusGeometry args={[0.25, 0.026, 10, 40]} />
                <meshStandardMaterial
                  color={SILVER}
                  metalness={1}
                  roughness={0.25}
                  envMapIntensity={1.4}
                />
              </mesh>
              {[0, 1, 2, 3, 4].map((s) => (
                <mesh key={s} rotation={[0, 0, (s * Math.PI) / 5]}>
                  <boxGeometry args={[0.018, 0.46, 0.016]} />
                  <meshStandardMaterial
                    color="#9C9CA5"
                    metalness={1}
                    roughness={0.3}
                  />
                </mesh>
              ))}
              <mesh>
                <circleGeometry args={[0.06, 20]} />
                <meshBasicMaterial
                  color="#FFFFFF"
                  toneMapped={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          </group>
        );
      })}
    </>
  );
}

function Interior() {
  return (
    <group>
      {/* Cabin floor */}
      <mesh position={[-0.15, 0.3, 0]}>
        <boxGeometry args={[1.5, 0.05, 1.0]} />
        <meshStandardMaterial color="#0C0C0F" roughness={0.8} />
      </mesh>

      {/* Front seats with glowing white markers */}
      {[0.3, -0.3].map((z) => (
        <group key={z} position={[0.08, 0, z]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.44, 0.12, 0.36]} />
            <meshStandardMaterial {...SEAT_MAT} />
          </mesh>
          <mesh position={[-0.16, 0.74, 0]} rotation={[0, 0, 0.14]}>
            <boxGeometry args={[0.12, 0.44, 0.36]} />
            <meshStandardMaterial {...SEAT_MAT} />
          </mesh>
          <mesh position={[-0.2, 0.96, 0]}>
            <boxGeometry args={[0.05, 0.02, 0.26]} />
            <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Rear family bench */}
      <mesh position={[-0.74, 0.52, 0]}>
        <boxGeometry args={[0.46, 0.12, 0.92]} />
        <meshStandardMaterial {...SEAT_MAT} />
      </mesh>
      <mesh position={[-0.98, 0.74, 0]} rotation={[0, 0, 0.12]}>
        <boxGeometry args={[0.12, 0.44, 0.92]} />
        <meshStandardMaterial {...SEAT_MAT} />
      </mesh>
      <mesh position={[-1.02, 0.96, 0]}>
        <boxGeometry args={[0.05, 0.02, 0.74]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Door({ side, geos, doorRef }) {
  const pivot = [-0.06, 1.03, 0];

  return (
    <group position={pivot} ref={doorRef}>
      <group position={[-pivot[0], -pivot[1], -pivot[2]]}>
        {/* Door body */}
        <mesh geometry={geos.door} position={[0, 0, side * 0.615]}>
          <meshPhysicalMaterial {...BODY_MAT} />
        </mesh>
        <lineSegments
          geometry={geos.doorEdges}
          position={[0, 0, side * 0.615]}
        >
          <lineBasicMaterial
            color={SILVER}
            transparent
            opacity={0.6}
            depthWrite={false}
          />
        </lineSegments>

        {/* Smoked side window */}
        <mesh geometry={geos.window} position={[0, 0, side * 0.648]}>
          <meshPhysicalMaterial {...GLASS_MAT} side={THREE.DoubleSide} />
        </mesh>

        {/* Gullwing roof wing */}
        <mesh position={[-0.1, 1.06, side * 0.345]}>
          <boxGeometry args={[0.9, 0.035, 0.5]} />
          <meshPhysicalMaterial {...BODY_MAT} />
        </mesh>
        <mesh position={[-0.1, 1.082, side * 0.585]}>
          <boxGeometry args={[0.82, 0.012, 0.018]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>

        {/* White LED strip along the lower door */}
        <mesh position={[-0.11, 0.445, side * 0.647]}>
          <boxGeometry args={[1.0, 0.014, 0.01]} />
          <meshBasicMaterial
            color="#FFFFFF"
            transparent
            opacity={0.95}
            toneMapped={false}
          />
        </mesh>

        {/* Brushed silver door handle */}
        <mesh position={[-0.3, 0.78, side * 0.651]}>
          <boxGeometry args={[0.22, 0.02, 0.012]} />
          <meshStandardMaterial
            color="#DADAE0"
            metalness={1}
            roughness={0.25}
          />
        </mesh>
      </group>
    </group>
  );
}

function Car({ geos, pointer, reduceMotion, openRef, glowMat }) {
  const car = useRef(null);
  const doorPos = useRef(null);
  const doorNeg = useRef(null);
  const interiorLight = useRef(null);
  const open = useRef(0);

  useFrame((state, dt) => {
    const g = car.current;
    if (!g) return;

    const k = 1 - Math.pow(0.0015, dt);
    const targetOpen = openRef?.current ?? 0;
    open.current = THREE.MathUtils.lerp(open.current, targetOpen, k);
    const o = open.current;

    /* Both gullwing doors swing open as scroll progress rises. */
    const theta = o * 1.15;
    if (doorPos.current) doorPos.current.rotation.x = -theta;
    if (doorNeg.current) doorNeg.current.rotation.x = theta;

    const t = state.clock.elapsedTime;
    const idle = reduceMotion ? 0 : 1;
    const px = pointer.current.x;
    const py = pointer.current.y;

    const targetRotY =
      -0.62 -
      o * 0.42 +
      px * 0.28 * idle +
      Math.sin(t * 0.3) * 0.05 * idle;
    const targetRotX =
      -py * 0.07 * idle + Math.sin(t * 0.6) * 0.012 * idle;

    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRotY, k);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, k);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, px * 0.02 * idle, k);
    g.position.y = 0.1 + Math.sin(t * 1.1) * 0.025 * idle;

    if (interiorLight.current) {
      interiorLight.current.intensity = 0.5 + o * 5;
    }
  });

  return (
    <group ref={car} position={[0, 0.1, 0]} rotation={[0, -0.62, 0]}>
      {/* Matte obsidian chassis */}
      <mesh geometry={geos.body}>
        <meshPhysicalMaterial {...BODY_MAT} />
      </mesh>
      <lineSegments geometry={geos.bodyEdges}>
        <lineBasicMaterial
          color={SILVER}
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </lineSegments>

      <Wheels />
      <Interior />

      {/* Smoked windshield + rear glass + center roof spine */}
      <mesh position={[0.635, 0.87, 0]} rotation={[0, 0, -0.54]}>
        <boxGeometry args={[0.74, 0.035, 1.06]} />
        <meshPhysicalMaterial {...GLASS_MAT} />
      </mesh>
      <mesh position={[-1.135, 0.865, 0]} rotation={[0, 0, 0.38]}>
        <boxGeometry args={[0.89, 0.035, 1.0]} />
        <meshPhysicalMaterial {...GLASS_MAT} />
      </mesh>
      <mesh position={[-0.1, 1.055, 0]}>
        <boxGeometry args={[0.9, 0.05, 0.2]} />
        <meshPhysicalMaterial {...BODY_MAT} />
      </mesh>

      {/* Gullwing doors */}
      <Door side={1} geos={geos} doorRef={doorPos} />
      <Door side={-1} geos={geos} doorRef={doorNeg} />

      {/* White LED headlight bar */}
      <mesh position={[2.02, 0.45, 0]}>
        <boxGeometry args={[0.04, 0.045, 0.86]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
      <mesh
        position={[2.1, 0.46, 0]}
        rotation={[0, Math.PI / 2, 0]}
        material={glowMat}
      >
        <planeGeometry args={[2.6, 0.9]} />
      </mesh>

      {/* White LED tail bar */}
      <mesh position={[-2.03, 0.57, 0]}>
        <boxGeometry args={[0.04, 0.04, 0.9]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.9}
          toneMapped={false}
        />
      </mesh>
      <mesh
        position={[-2.12, 0.57, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        material={glowMat}
      >
        <planeGeometry args={[2.3, 0.7]} />
      </mesh>

      <pointLight
        ref={interiorLight}
        position={[0, 1.0, 0]}
        color="#FFFFFF"
        intensity={0.5}
        distance={3.4}
      />
    </group>
  );
}

function Stage({ pointer, reduceMotion, glowMat, textTex, openRef }) {
  const tilt = useRef(null);

  const geos = useMemo(() => {
    const body = makeBodyGeometry();
    const door = makeDoorGeometry();
    return {
      body,
      bodyEdges: new THREE.EdgesGeometry(body, 28),
      door,
      doorEdges: new THREE.EdgesGeometry(door, 30),
      window: makeDoorWindowGeometry(),
    };
  }, []);

  useFrame((_, dt) => {
    const g = tilt.current;
    if (!g) return;
    if (reduceMotion) {
      g.rotation.set(0, 0, 0);
      return;
    }
    const k = 1 - Math.pow(0.002, dt);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, pointer.current.x * 0.12, k);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -pointer.current.y * 0.05, k);
  });

  return (
    <group ref={tilt}>
      <Turntable reduceMotion={reduceMotion} textTex={textTex} glowMat={glowMat} />
      <Car
        geos={geos}
        pointer={pointer}
        reduceMotion={reduceMotion}
        openRef={openRef}
        glowMat={glowMat}
      />
      <Dust reduceMotion={reduceMotion} />
    </group>
  );
}

/* --------------------------------- wrapper ------------------------------- */

export default function HeroScene3D({ className = "", openRef }) {
  const reduceMotion = useReducedMotion();
  const pointer = useRef({ x: 0, y: 0 });
  const wrapRef = useRef(null);

  const glowMat = useMemo(() => makeGlowMaterial(0.32), []);
  const textTex = useMemo(() => makeRimTexture(), []);

  useEffect(
    () => () => {
      glowMat.dispose();
      textTex.dispose();
    },
    [glowMat, textTex],
  );

  const handleMove = (event) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointer.current.x = THREE.MathUtils.clamp(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -1,
      1,
    );
    pointer.current.y = THREE.MathUtils.clamp(
      ((event.clientY - rect.top) / rect.height) * 2 - 1,
      -1,
      1,
    );
  };

  const handleLeave = () => {
    pointer.current.x = 0;
    pointer.current.y = 0;
  };

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ touchAction: "pan-y" }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
    >
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 2.35, 9.2], fov: 28, near: 0.1, far: 60 }}
        frameloop={reduceMotion ? "demand" : "always"}
        style={{ touchAction: "pan-y" }}
      >
        <StudioEnvironment />
        <CameraRig openRef={openRef} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[5, 8, 6]} intensity={2.4} />
        <directionalLight
          position={[-6, 4, -5]}
          intensity={2.0}
          color="#D9D9E0"
        />
        <pointLight
          position={[3.2, 1.2, 0.6]}
          intensity={10}
          distance={8}
          color="#FFFFFF"
        />
        <Stage
          pointer={pointer}
          reduceMotion={reduceMotion}
          glowMat={glowMat}
          textTex={textTex}
          openRef={openRef}
        />
      </Canvas>
    </div>
  );
}

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useBookingStore } from '../store/useBookingStore';

// Reference-matched warm obsidian-espresso night palette + realistic Dhaka daylight palette
const DAY_TOP = new THREE.Color('#537d9f');
const DAY_MID = new THREE.Color('#91acc3');
const DAY_HORIZON = new THREE.Color('#dfcbb1');
const DAY_FOG = new THREE.Color('#d8c5ae');
const DAY_BG = new THREE.Color('#7db8eb');

const NIGHT_TOP = new THREE.Color('#080d14');
const NIGHT_MID = new THREE.Color('#121b25');
const NIGHT_HORIZON = new THREE.Color('#242d43');
const NIGHT_FOG = new THREE.Color('#120d10');
const NIGHT_BG = new THREE.Color('#0a080b');

const HEMI_SKY_NIGHT = new THREE.Color('#eedcc6');
const HEMI_SKY_DAY = new THREE.Color('#d8ecff');
const HEMI_GND_NIGHT = new THREE.Color('#261a1b');
const HEMI_GND_DAY = new THREE.Color('#3b5f41');
const KEY_NIGHT = new THREE.Color('#fff2d9');
const KEY_DAY = new THREE.Color('#fff4db');
const FILL_NIGHT = new THREE.Color('#e3c7be');
const FILL_DAY = new THREE.Color('#dcebff');

/**
 * Dual-mood cinematic lighting rig:
 * - NIGHT MODE matches the warm editorial floodlit atmosphere from the reference video
 *   (obsidian-espresso sky, warm ivory-amber floodlights, soft rose-champagne plaza glow,
 *   warm tungsten bowl fill — zero harsh blue/neon cast).
 * - DAY MODE delivers crisp sunlit blue-sky realism across both Mirpur & Football.
 */
export function Lighting() {
  const timeOfDay = useBookingStore((s) => s.timeOfDay);
  const sport = useBookingStore((s) => s.selectedEvent.sport);
  const blendRef = useRef(timeOfDay === 'day' ? 1 : 0);
  const settledMode = useRef('');

  const fogRef = useRef<THREE.Fog>(null);
  const bgRef = useRef<THREE.Color>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const pitchPoolRef = useRef<THREE.PointLight>(null);
  const towerLightRefs = useRef<Array<THREE.PointLight | null>>([]);
  const skyMeshRef = useRef<THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>>(null);
  const starsMatRef = useRef<THREE.PointsMaterial>(null);

  const skyGeo = useMemo(() => new THREE.SphereGeometry(520, 28, 20), []);
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: NIGHT_TOP.clone() },
          uMid: { value: NIGHT_MID.clone() },
          uHorizon: { value: NIGHT_HORIZON.clone() },
          uDayBlend: { value: 0 },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          uniform float uDayBlend;
          varying vec3 vWorldPos;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = dir.y;
            vec3 col = mix(uHorizon, uMid, smoothstep(-0.08, 0.28, h));
            col = mix(col, uTop, smoothstep(0.28, 0.85, h));

            // Warm sun disc glow during Day Mode
            vec3 sunDir = normalize(vec3(0.55, 0.62, 0.56));
            float sunDot = max(dot(dir, sunDir), 0.0);
            col += vec3(1.0, 0.94, 0.78) * pow(sunDot, 120.0) * 0.65 * uDayBlend;
            col += vec3(1.0, 0.92, 0.76) * pow(sunDot, 8.0) * 0.14 * uDayBlend;

            vec3 moonDir = normalize(vec3(-0.64, 0.32, -0.78));
            float moonDot = max(dot(dir, moonDir), 0.0);
            float moon = smoothstep(0.99975, 0.99983, moonDot);
            col += vec3(0.72, 0.81, 0.95) * (moon + pow(moonDot, 115.0) * 0.08) * (1.0 - uDayBlend);

            // Haze above the nighttime desert horizon.
            float horizonGlow = exp(-abs(h) * 6.5);
            col += vec3(0.024, 0.029, 0.035) * horizonGlow * (1.0 - uDayBlend);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );

  const starPositions = useMemo(() => {
    const count = 480;
    const arr = new Float32Array(count * 3);
    const prng = (n: number) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };
    for (let i = 0; i < count; i++) {
      const theta = prng(i * 3 + 1) * Math.PI * 2;
      const phi = prng(i * 3 + 2) * Math.PI * 0.44 + 0.08;
      const r = 420 + prng(i * 3 + 3) * 48;
      arr[i * 3] = r * Math.cos(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi);
      arr[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    const mode = `${sport}/${timeOfDay}`;
    if (settledMode.current === mode) return;
    settledMode.current = '';
    const target = timeOfDay === 'day' ? 1 : 0;
    blendRef.current = THREE.MathUtils.lerp(blendRef.current, target, Math.min(1, delta * 4.5));
    if (Math.abs(blendRef.current - target) < 0.001) {
      blendRef.current = target;
      settledMode.current = mode;
    }
    const d = blendRef.current;
    const n = 1 - d;

    const mat = skyMeshRef.current?.material;
    if (mat) {
      mat.uniforms.uTop.value.lerpColors(NIGHT_TOP, DAY_TOP, d);
      mat.uniforms.uMid.value.lerpColors(NIGHT_MID, DAY_MID, d);
      mat.uniforms.uHorizon.value.lerpColors(NIGHT_HORIZON, DAY_HORIZON, d);
      mat.uniforms.uDayBlend.value = d;
    }

    if (fogRef.current) {
      fogRef.current.color.lerpColors(NIGHT_FOG, DAY_FOG, d);
      fogRef.current.near = THREE.MathUtils.lerp(200, 290, d);
      fogRef.current.far = THREE.MathUtils.lerp(565, 690, d);
    }
    if (bgRef.current) {
      bgRef.current.lerpColors(NIGHT_BG, DAY_BG, d);
    }
    if (starsMatRef.current) {
      starsMatRef.current.opacity = 0.25 * n;
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.95, 1.38, d);
      hemiRef.current.color.lerpColors(HEMI_SKY_NIGHT, HEMI_SKY_DAY, d);
      hemiRef.current.groundColor.lerpColors(HEMI_GND_NIGHT, HEMI_GND_DAY, d);
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(0.19, 0.28, d);
    }
    if (keyRef.current) {
      keyRef.current.position.set(
        THREE.MathUtils.lerp(-55, 118, d),
        THREE.MathUtils.lerp(122, 145, d),
        THREE.MathUtils.lerp(72, 96, d),
      );
      keyRef.current.intensity = THREE.MathUtils.lerp(2.55, 2.85, d);
      keyRef.current.color.lerpColors(KEY_NIGHT, KEY_DAY, d);
    }
    if (fillRef.current) {
      fillRef.current.intensity = THREE.MathUtils.lerp(1.15, 0.65, d);
      fillRef.current.color.lerpColors(FILL_NIGHT, FILL_DAY, d);
    }
    if (pitchPoolRef.current) {
      pitchPoolRef.current.intensity = THREE.MathUtils.lerp(2350, 0, d);
    }
    towerLightRefs.current.forEach((light) => {
      if (light) {
        light.intensity = THREE.MathUtils.lerp(sport === 'cricket' ? 1250 : 620, 0, d);
      }
    });
  });

  const towerPositions: Array<[number, number, number]> =
    sport === 'cricket'
      ? [
          [82, 52, -84],
          [82, 52, 84],
          [-82, 52, 84],
          [-82, 52, -84],
        ]
      : [
          [-44, 34, -26],
          [44, 34, -26],
          [-44, 34, 26],
          [44, 34, 26],
        ];

  return (
    <group name="lighting-rig">
      <color ref={bgRef} attach="background" args={['#0a080b']} />
      <fog ref={fogRef} attach="fog" args={['#120d10', 200, 470]} />

      <mesh ref={skyMeshRef} geometry={skyGeo} material={skyMat} renderOrder={-10} />

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={starsMatRef}
          color="#efe7dc"
          size={1.0}
          sizeAttenuation
          transparent
          opacity={0.25}
          depthWrite={false}
        />
      </points>

      <hemisphereLight ref={hemiRef} args={['#eedcc6', '#261a1b', 0.95]} />
      <ambientLight ref={ambientRef} intensity={0.32} color="#f5e6d3" />

      <directionalLight
        ref={keyRef}
        position={[-55, 122, 72]}
        intensity={2.55}
        color="#fff2d9"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={20}
        shadow-camera-far={340}
        shadow-camera-left={-135}
        shadow-camera-right={135}
        shadow-camera-top={135}
        shadow-camera-bottom={-135}
        shadow-bias={-0.0006}
        shadow-normalBias={0.09}
      />

      <directionalLight ref={fillRef} position={[88, 96, -78]} intensity={1.15} color="#e3c7be" />

      {/* Warm-white overhead pitch floodlight pool (reference broadcast glow) */}
      <pointLight ref={pitchPoolRef} position={[0, 46, 0]} intensity={2350} distance={185} decay={2} color="#fff7e2" />

      {towerPositions.map((pos, idx) => (
        <pointLight
          key={idx}
          ref={(el) => {
            towerLightRefs.current[idx] = el;
          }}
          position={pos}
          intensity={sport === 'cricket' ? 1250 : 620}
          distance={170}
          decay={2}
          color="#fff4db"
        />
      ))}

    </group>
  );
}

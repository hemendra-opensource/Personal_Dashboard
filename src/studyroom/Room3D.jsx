import { useEffect, useMemo, useRef, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

// 좌석 10개의 위치 [x, z]
const seatList = [];
for (let i = 0; i < 10; i++) {
  seatList.push({ key: "s" + (i + 1), x: (i % 5) * 2 - 4, z: i < 5 ? -1.5 : 1.5 });
}

// 밀리초를 00:00:00 형태로 변환
function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const list = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60];
  return list.map((n) => String(n).padStart(2, "0")).join(":");
}

// 이름표: 캔버스에 글자를 그려서 항상 정면을 보는 sprite로 표시
function NameTag({ text, time }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 100;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 256, 100);
    ctx.fillStyle = "#222";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 30, 240);
    ctx.font = "28px sans-serif";
    ctx.fillText(time, 128, 72, 240);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [text, time]);

  // 이전 이미지는 메모리에서 삭제
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={[0, 2, 0]} scale={[1.6, 0.625, 1]}>
      <spriteMaterial map={texture} toneMapped={false} />
    </sprite>
  );
}

// 말풍선
function ChatBubble({ text }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 80;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff3a0";
    ctx.beginPath();
    ctx.roundRect(0, 0, 512, 80, 30);
    ctx.fill();
    ctx.fillStyle = "#222";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 40, 480);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [text]);

  useEffect(() => () => texture.dispose(), [texture]);

  // 다른 물체에 가려지지 않게 depthTest 끔
  return (
    <sprite position={[0, 2.65, 0]} scale={[3.2, 0.5, 1]} renderOrder={1}>
      <spriteMaterial map={texture} toneMapped={false} depthTest={false} />
    </sprite>
  );
}

// 도형으로 만든 캐릭터
function Character({ name, color, rest, start, since, studied, chat }) {
  const body = useRef();
  const [now, setNow] = useState(Date.now());

  // 1초마다 현재 시각 갱신
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // 휴식 시간을 뺀 공부 시간
  const total = studied + (rest ? 0 : now - since);

  // 시작 시각을 시:분 형태로 변환
  const time = new Date(start).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });

  // 숨쉬는 것처럼 위아래로 움직임
  useFrame((state) => {
    // 휴식 중에는 천천히 움직임
    const speed = rest ? 0.7 : 2;
    body.current.position.y = Math.sin(state.clock.elapsedTime * speed) * 0.03;
  });

  return (
    <group ref={body}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.3, 8, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color="#ffe3c9" />
      </mesh>
      {/* 눈 (책상 쪽을 바라봄) */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.28, -0.28]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
      <NameTag text={name + (rest ? " 휴식 중" : " 공부 중")} time={time + " 시작 · " + formatTime(total)} />
      {chat && <ChatBubble text={chat} />}
    </group>
  );
}

// 책상 + 방석 + (앉은 사람)
function Seat({ x, z, user, onClick }) {
  return (
    <group position={[x, 0, z]}>
      {/* 방석 */}
      <mesh position={[0, 0.1, 0]} onClick={onClick} receiveShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.2, 32]} />
        <meshStandardMaterial color={!user ? "#8ee59b" : user.rest ? "#ffe066" : "#ffab91"} />
      </mesh>
      {/* 책상 */}
      <mesh position={[0, 0.55, -0.75]} castShadow>
        <boxGeometry args={[1.3, 0.1, 0.6]} />
        <meshStandardMaterial color="#f2c78f" />
      </mesh>
      <mesh position={[0, 0.25, -0.75]}>
        <boxGeometry args={[1.1, 0.5, 0.1]} />
        <meshStandardMaterial color="#dba66b" />
      </mesh>
      {user && <Character name={user.name} color={user.color} rest={user.rest} start={user.start} since={user.since} studied={user.studied} chat={user.chat} />}
    </group>
  );
}

export default function Room3D({ seats, onSit }) {
  return (
    <div style={{ width: "100%", height: 500 }}>
      <Canvas flat shadows="percentage" camera={{ position: [0, 6, 8], fov: 50 }}>
        <color attach="background" args={["#cdeeff"]} />
        <ambientLight intensity={1.7} />
        <hemisphereLight args={["#ffffff", "#ffe8c2", 0.7]} />
        <directionalLight position={[3, 8, 5]} intensity={1.2} castShadow />

        {/* 바닥 */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[13, 9]} />
          <meshStandardMaterial color="#fff4dc" />
        </mesh>

        {seatList.map((s) => (
          <Seat key={s.key} x={s.x} z={s.z} user={seats[s.key]} onClick={() => onSit(s.key)} />
        ))}

        {/* 드래그로 회전, 휠로 확대 */}
        <OrbitControls minDistance={4} maxDistance={14} maxPolarAngle={Math.PI / 2.2} />
      </Canvas>
    </div>
  );
}
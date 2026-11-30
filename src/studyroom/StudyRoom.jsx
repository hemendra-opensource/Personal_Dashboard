import { useEffect, useState } from "react";
import { ref, onValue, runTransaction, onDisconnect, remove, update } from "firebase/database";
import { db } from "./firebase";
import Room3D from "./Room3D";
import Chat from "./Chat";

const myId = crypto.randomUUID();
const colors = ["#ef476f", "#ffd166", "#06d6a0", "#118ab2", "#9b5de5"];

export default function StudyRoom({ name, onEnter, onExit }) {
  const [seats, setSeats] = useState({});
  const [color, setColor] = useState(colors[0]);

  // 좌석 정보가 바뀔 때마다 화면 갱신
  useEffect(() => {
    return onValue(ref(db, "seats"), (snap) => setSeats(snap.val() || {}));
  }, []);

  const mySeat = Object.keys(seats).find((key) => seats[key].id === myId);

  async function sit(key) {
    if (mySeat) return;
    const seatRef = ref(db, "seats/" + key);
    // 빈자리일 때만 앉기
    const result = await runTransaction(seatRef, (cur) => {
      const now = Date.now();
      if (cur === null) return { id: myId, name: name, color: color, start: now, since: now, studied: 0 };
    });
    if (result.committed) {
      onDisconnect(seatRef).remove(); // 창 닫으면 자동 퇴실
      onEnter();
    }
  }

  // 공부 중 <-> 휴식 중 전환
  async function toggleRest() {
    const me = seats[mySeat];
    const rest = !me.rest;
    const now = Date.now();
    // 휴식 시작: 공부한 시간 누적 / 다시 공부: 시작점 갱신
    const data = rest ? { rest: rest, studied: me.studied + (now - me.since) } : { rest: rest, since: now };
    await update(ref(db, "seats/" + mySeat), data);
    if (rest) onExit();
    else onEnter();
  }

  async function leave() {
    const seatRef = ref(db, "seats/" + mySeat);
    await onDisconnect(seatRef).cancel();
    await remove(seatRef);
    onExit();
  }

  return (
    <div>
      <p>캐릭터 색을 고르고 초록색 방석을 클릭하세요.</p>
      {colors.map((c) => (
        <button key={c} onClick={() => setColor(c)}
          style={{ background: c, width: 28, height: 28, margin: 4, borderRadius: 14, border: color === c ? "3px solid black" : "none" }} />
      ))}
      {mySeat && (
        <>
          <button onClick={toggleRest}>{seats[mySeat].rest ? "다시 공부" : "휴식"}</button>
          <button onClick={leave}>퇴실</button>
        </>
      )}
      <Room3D seats={seats} onSit={sit} />
      {/* 휴식 중일 때만 채팅 가능 */}
      {mySeat && seats[mySeat].rest && <Chat seatKey={mySeat} />}
    </div>
  );
}
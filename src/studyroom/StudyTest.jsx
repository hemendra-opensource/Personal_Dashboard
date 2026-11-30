import { useState } from "react";
import StudyRoom from "./StudyRoom";
import "./studyroom.css";

export default function StudyTest() {
  const [name, setName] = useState("");

  return (
    <div className="study-room p-4">
      {/* 창마다 닉네임을 따로 입력 */}
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="닉네임 입력"
        maxLength={8}
      />
      <StudyRoom
        name={name || "익명"}
        onEnter={() => console.log("입실")}
        onExit={() => console.log("퇴실")}
      />
    </div>
  );
}

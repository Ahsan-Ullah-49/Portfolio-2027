"use client";
// Development only: shows the robot alone, so a script can take pictures of his poses.
import { useEffect, useRef } from "react";
import { robotScene, type RobotInput } from "@/three/robot/scene";
export default function Shoot() {
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const i: RobotInput = {
      weather: "",
      ride: "walk",
      mood: "",
      place: "stand",
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
      wind: 0,
      pick: "scissors",
    };
    void robotScene(c.current!, i, () => {}).then((s) => {
      s.size(510, 690, 1);
      let t = 0;
      Object.assign(window, {
        bot: s,
        inp: i,
        run: (sec: number) => {
          for (let k = 0; k < sec * 60; k++) s.draw(1 / 60, (t += 1 / 60));
          s.draw(1 / 60, (t += 1 / 60));
          return c.current!.toDataURL("image/png");
        },
      });
    });
  }, []);
  return <canvas ref={c} style={{ width: 510, height: 690 }} />;
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Button, MetricList, buttonClass } from "@/components/ui";
import { site } from "@/content/profile";
import { prefersReducedMotion } from "@/features/motion/motion";
import s from "./story.module.css";

/**
 * 지루한 이력서 한 장에서 시작해, 이력서의 흔한 한 줄을 실제 수치 장면으로 하나씩 바꿔 보여 주는 페이지.
 * 장면 안의 연출은 시간표(beat)대로 자동 재생된다.
 * 다음으로 넘기면 연출 중에는 그 장면의 다음 beat로, 마지막 beat에서는 다음 장면으로 간다.
 * 연출 페이지라 장면 전환은 디자인 원칙의 380ms보다 길게 둔다. 움직임 줄이기 설정에서는 각 장면의 마지막 상태만 보여 준다.
 */

/**
 * beats: 장면 안의 단계, at: 장면에 들어온 뒤 각 단계가 시작되는 시각(ms),
 * tail: 마지막 단계가 시작된 뒤 움직임이 멈추기까지의 시간(ms). 이 시간이 지나야 장면이 끝난 것으로 봄
 */
const SCENES = [
  { id: "boring", label: "지루한 이력서", beats: ["page"], at: [0], tail: 0 },
  { id: "render", label: "render 호출 2,340회 → 1회", beats: ["click", "storm", "fixed"], at: [0, 1600, 5000], tail: 1400 },
  { id: "save", label: "저장 실패율 18% → 2%", beats: ["spin", "fail", "fixed"], at: [0, 1500, 4600], tail: 1200 },
  {
    id: "merge",
    label: "머지 결과를 MR에서 검사",
    beats: ["branches", "broken", "gate", "caught", "passed"],
    at: [0, 1700, 4300, 5500, 7100],
    tail: 1300,
  },
  { id: "end", label: "다시 쓴 이력서", beats: ["end"], at: [0], tail: 0 },
] as const;

type SceneProps = { active: boolean; beat: string };

function isInteractive(target: EventTarget | null) {
  return target instanceof Element && target.closest("a, button, input, textarea, select, [contenteditable], dialog") !== null;
}

export function Story() {
  const [index, setIndex] = useState(0);
  const [beat, setBeat] = useState(0);
  // 장면의 마지막 움직임까지 끝났는지. 끝나면 다음 버튼을 강조해 넘겨도 된다는 신호를 줌
  const [settled, setSettled] = useState(true);
  // 장면에 들어올 때마다 key를 바꿔 연출을 처음부터 다시 재생
  const [runs, setRuns] = useState<number[]>(() => SCENES.map(() => 0));
  const lastBeat = SCENES[index].beats.length - 1;

  const go = useCallback((next: number) => {
    const target = Math.max(0, Math.min(SCENES.length - 1, next));
    setIndex(target);
    // 움직임 줄이기 설정이면 각 장면의 마지막 상태만 보여 줌
    setBeat(prefersReducedMotion() ? SCENES[target].beats.length - 1 : 0);
    setSettled(false);
    setRuns((r) => r.map((v, i) => (i === target ? v + 1 : v)));
  }, []);

  // 자동 재생: 지금 단계가 시작된 때부터 다음 단계까지의 간격만큼 기다림. 사용자가 단계를 넘기면 그 시점부터 다시 셈
  useEffect(() => {
    if (beat >= lastBeat) return;
    const { at } = SCENES[index];
    const t = setTimeout(() => setBeat((b) => b + 1), at[beat + 1] - at[beat]);
    return () => clearTimeout(t);
  }, [index, beat, lastBeat]);

  useEffect(() => {
    if (beat < lastBeat) return;
    const t = setTimeout(() => setSettled(true), prefersReducedMotion() ? 0 : SCENES[index].tail);
    return () => clearTimeout(t);
  }, [index, beat, lastBeat]);

  const next = useCallback(() => {
    if (beat < lastBeat) setBeat(beat + 1);
    else go(index + 1);
  }, [beat, lastBeat, go, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isInteractive(e.target) && (e.key === " " || e.key === "Enter")) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, [contenteditable], dialog")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        go(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, next]);

  const onStageClick = (e: MouseEvent) => {
    if (isInteractive(e.target)) return;
    next();
  };

  const lastScene = index === SCENES.length - 1;
  const scene = SCENES[index];
  const total = scene.at[scene.at.length - 1] + scene.tail;
  // 지금 단계가 시작될 때의 진행률에서 다음 단계가 시작될 때의 진행률까지 채움
  const fillFrom = total ? scene.at[beat] / total : 1;
  const fillTo = beat < lastBeat ? scene.at[beat + 1] / total : 1;
  const fillMs = beat < lastBeat ? scene.at[beat + 1] - scene.at[beat] : scene.tail;

  return (
    <div className={s.story}>
      <h1 className="visually-hidden">지루하지 않은 이력서</h1>
      <div className={s.stage} data-scene={SCENES[index].id} onClick={onStageClick}>
        {SCENES.map((scene, i) => {
          const state = i < index ? "past" : i === index ? "active" : "future";
          const Scene = SCENE_COMPONENTS[scene.id];
          return (
            <section
              key={`${scene.id}-${runs[i]}`}
              className={s.scene}
              data-scene={scene.id}
              data-state={state}
              inert={state !== "active"}
              aria-labelledby={`story-${scene.id}`}
            >
              <Scene active={state === "active"} beat={scene.beats[i === index ? beat : 0]} />
            </section>
          );
        })}

        <div className={s.topBar}>
          <ol className={s.progress} aria-label="장면">
            {SCENES.map((scene, i) => (
              <li key={scene.id} data-state={i < index ? "past" : i === index ? "active" : "future"}>
                {i === index && (
                  <span
                    key={`${runs[i]}-${beat}`}
                    className={s.fill}
                    style={{ "--from": fillFrom, "--to": fillTo, "--dur": `${fillMs}ms` } as CSSProperties}
                  />
                )}
                <span className="visually-hidden">
                  {i + 1}. {scene.label}
                  {i === index ? " (현재 장면)" : ""}
                </span>
              </li>
            ))}
          </ol>
          {!lastScene && (
            <Link href="/" className={s.skip}>
              이력서로 바로 보기 <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>

        <div className={s.bottomBar}>
          {index > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => go(index - 1)}>
              <span aria-hidden="true">←</span> 이전
            </Button>
          ) : (
            <span aria-hidden="true" />
          )}
          <span className={s.count} aria-hidden="true">
            {index + 1} / {SCENES.length}
          </span>
          {lastScene ? (
            <Button size="sm" onClick={() => go(0)}>
              <span aria-hidden="true">↺</span> 처음부터
            </Button>
          ) : (
            // 재생 중에는 한 단계씩 넘기는 보조 버튼, 장면이 끝나면 다음 장면으로 가는 주 버튼
            <Button variant={settled ? "primary" : "ghost"} size="sm" onClick={next} data-pulse={settled || undefined}>
              다음 <span aria-hidden="true">→</span>
            </Button>
          )}
        </div>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {SCENES.length}개 장면 중 {index + 1}번째, {SCENES[index].label}
      </p>
    </div>
  );
}

/* ───────────── 01 지루한 이력서 ───────────── */

function SceneBoring() {
  return (
    <div className={s.boring}>
      <div className={s.paper}>
        <p className={s.docTitle}>이 력 서</p>
        <dl className={s.docTable}>
          <div>
            <dt>성명</dt>
            <dd>{site.name}</dd>
          </div>
          <div>
            <dt>지원 분야</dt>
            <dd>프론트엔드 개발</dd>
          </div>
          <div>
            <dt>자기소개</dt>
            <dd>항상 성실하고 책임감 있는 개발자입니다.</dd>
          </div>
        </dl>
        <p className={s.docHeading}>주요 역량</p>
        <ul className={s.docList}>
          <li data-pull data-mark>
            렌더링 최적화
          </li>
          <li data-mark>저장 안정성 개선</li>
          <li data-mark>CI/CD 구축</li>
          <li>원활한 커뮤니케이션</li>
        </ul>
        <div className={s.textbox}>
          <h2 id="story-boring">
            이 이력서는 지루합니다<span className={s.caret} aria-hidden="true" />
          </h2>
          {HANDLES.map((h) => (
            <span key={h} className={s.handle} data-h={h} aria-hidden="true" />
          ))}
        </div>
      </div>
      <p className={s.intro}>그래서 이 중 세 줄을, 실제로 한 일로 다시 써 봤습니다. (1분)</p>
    </div>
  );
}

const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

/* ───────────── 02 render 2,340 → 1 ───────────── */

type RenderBeat = "click" | "storm" | "fixed";
const RENDER_TOTAL = 2340;
/** beat마다 캔버스 애니메이션이 끝나는 시각(ms). 그 뒤로는 그리지 않음 */
const RENDER_LIMIT: Record<RenderBeat, number> = { click: 1600, storm: 3200, fixed: 1400 };

function SceneRender({ active, ...props }: SceneProps) {
  const beat = props.beat as RenderBeat;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !active) return;
    const style = getComputedStyle(canvas);
    const ink = style.color;
    const flash = style.getPropertyValue("--story-flash").trim();
    const reduced = prefersReducedMotion();
    const start = performance.now();
    let raf = 0;

    const draw = (elapsed: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cell = w < 600 ? 14 : 18;
      const size = cell - 5;
      const cols = Math.max(1, Math.floor(w / cell));
      const rows = Math.max(1, Math.floor(h / cell));
      const ox = (w - cols * cell) / 2;
      const oy = (h - rows * cell) / 2;
      const tc = Math.floor(cols * 0.62);
      const tr = Math.floor(rows * 0.4);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const target = r === tr && c === tc;
          let heat = 0;
          if (beat === "storm") {
            const d = Math.hypot(c - tc, r - tr);
            // 클릭한 장비에서 번지는 세 번의 파도
            for (let k = 0; k < 3; k++) {
              const x = elapsed - k * 650 - d * 22;
              if (x >= 0 && x < 420) heat = Math.max(heat, 1 - x / 420);
            }
          } else if (beat === "fixed" && target) {
            const x = elapsed - 250;
            heat = x >= 0 && x < 700 ? 1 - x / 700 : 0;
          }
          const x = ox + c * cell;
          const y = oy + r * cell;
          ctx.globalAlpha = target && (beat === "storm" || beat === "fixed") ? 1 : 0.2 + (1 - 0.2) * heat * 0.6;
          ctx.fillStyle = ink;
          ctx.fillRect(x, y, size, size);
          if (heat > 0) {
            ctx.globalAlpha = heat;
            ctx.fillStyle = flash;
            ctx.fillRect(x, y, size, size);
          }
          if (target && (beat !== "click" || elapsed > 650)) {
            ctx.globalAlpha = 1;
            ctx.strokeStyle = flash;
            ctx.lineWidth = 2;
            ctx.strokeRect(x - 3, y - 3, size + 6, size + 6);
          }
        }
      }

      // 클릭 장면의 커서
      if (beat === "click" || beat === "fixed") {
        const tx = ox + tc * cell + size / 2;
        const ty = oy + tr * cell + size / 2;
        const p = beat === "click" ? Math.min(1, elapsed / 650) : 1;
        const e = 1 - Math.pow(1 - p, 3);
        const cx = tx + (1 - e) * cell * 6;
        const cy = ty + (1 - e) * cell * 4;
        ctx.globalAlpha = 1;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy + 18);
        ctx.lineTo(cx + 5, cy + 13);
        ctx.lineTo(cx + 12, cy + 13);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (countRef.current) {
        let n = 0;
        if (beat === "storm") n = Math.round(RENDER_TOTAL * (1 - Math.pow(1 - Math.min(1, elapsed / 2600), 3)));
        else if (beat === "fixed") n = elapsed > 250 ? 1 : RENDER_TOTAL;
        countRef.current.textContent = n.toLocaleString("en-US");
      }
    };

    const limit = RENDER_LIMIT[beat];
    const loop = (now: number) => {
      const elapsed = now - start;
      draw(Math.min(elapsed, limit));
      if (elapsed < limit) raf = requestAnimationFrame(loop);
    };
    if (reduced) draw(limit);
    else raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => draw(reduced ? limit : Math.min(performance.now() - start, limit)));
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active, beat]);

  return (
    <div className={s.render}>
      <header className={s.head}>
        <p className={s.eyebrow}>
          이력서의 ‘렌더링 최적화’ · PlotPlan 도면 편집기
        </p>
        <h2 id="story-render" className={s.title}>
          {beat === "click" && "장비 하나를 클릭하면"}
          {beat === "storm" && "화면 전체가 다시 그려졌습니다."}
          {beat === "fixed" && "고친 뒤에는 1번."}
        </h2>
        <p className={s.counter} data-beat={beat}>
          <span ref={countRef}>0</span>
          <span className={s.unit}>회 render 호출</span>
        </p>
        <p className={s.caption} data-pending={beat !== "fixed" || undefined}>
          장비 768개, 노드 1,675개 mock에서 장비 1개를 클릭했을 때의 CanvasNode render 호출 합계. 수정 전 2,340회, 수정 후 1회.
        </p>
      </header>
      <canvas ref={canvasRef} className={s.canvas} aria-hidden="true" />
    </div>
  );
}

/* ───────────── 03 저장 실패 18% → 2% ───────────── */

type SaveBeat = "spin" | "fail" | "fixed";

/** 끝나지 않는 저장 18개와, 고친 뒤에도 실패하는 2개. 화면에 고르게 흩어지도록 고른 고정 위치 */
const STUCK = new Set([3, 11, 17, 24, 29, 36, 42, 47, 55, 58, 63, 71, 76, 82, 88, 90, 95, 99]);
const STILL_FAILING = new Set([29, 76]);
/** 완료되는 순서. 칸 번호를 섞은 고정 값이라 서버와 클라이언트 렌더가 같다 */
const ORDER = Array.from({ length: 100 }, (_, i) => (i * 37) % 100);

function SceneSave(props: SceneProps) {
  const beat = props.beat as SaveBeat;
  const stateOf = (i: number) => {
    if (beat === "spin") return "spin";
    if (!STUCK.has(i)) return "done";
    if (beat === "fail") return "spin";
    return STILL_FAILING.has(i) ? "retry" : "done";
  };
  return (
    <div className={s.save}>
      <header className={s.head}>
        <p className={s.eyebrow}>
          이력서의 ‘저장 안정성 개선’ · 미리캔버스 웹 디자인 도구
        </p>
        <h2 id="story-save" className={s.title}>
          {beat === "spin" && "저장 100번 중"}
          {beat === "fail" && "18번은 끝나지 않았습니다."}
          {beat === "fixed" && "고친 뒤에는 2번."}
        </h2>
        <p className={s.caption} data-pending={beat !== "fixed" || undefined}>
          미리캔버스 저장 실패율 18% → 2%. 저장 관련 VOC 비중은 25% → 6%. 남은 2%는 끝없는 로딩 대신 실패로 끝나 다시 시도할 수 있음.
        </p>
      </header>
      <ul className={s.saves} data-beat={beat} aria-hidden="true">
        {ORDER.map((order, i) => (
          <li key={i} data-s={stateOf(i)} style={{ "--d": `${order * 9}ms` } as CSSProperties} />
        ))}
      </ul>
    </div>
  );
}

/* ───────────── 04 머지 결과 검사 ───────────── */

type MergeBeat = "branches" | "broken" | "gate" | "caught" | "passed";

function SceneMerge(props: SceneProps) {
  const beat = props.beat as MergeBeat;
  const gated = beat === "gate" || beat === "caught" || beat === "passed";
  return (
    <div className={s.merge}>
      <header className={s.head}>
        <p className={s.eyebrow}>
          이력서의 ‘CI/CD 구축’ · PlotPlan 프론트엔드 팀
        </p>
        <h2 id="story-merge" className={s.title}>
          {beat === "branches" && "각자는 통과했는데"}
          {beat === "broken" && "합치자 깨졌습니다."}
          {gated && "그래서 합친 결과를 먼저 검사합니다."}
        </h2>
        <p className={s.caption} data-pending={beat !== "passed" || undefined}>
          대상 브랜치에 머지한 결과로 타입, 린트, 유닛, 빌드, E2E 검사. MR 검사 약 11분 → 5분은 도입 직후 기준이며 이후 다시 늘어남. 테스트 코드 3,731줄 순감.
        </p>
      </header>
      <svg className={s.flow} viewBox="0 0 600 300" data-beat={beat} aria-hidden="true">
        <path className={s.branch} d="M 20 70 C 170 70 210 150 340 150" pathLength={1} />
        <path className={s.branch} d="M 20 230 C 170 230 210 150 340 150" pathLength={1} />
        <path className={s.develop} d="M 340 150 L 560 150" pathLength={1} />
        <circle className={s.dot} cx="20" cy="70" r="7" />
        <circle className={s.dot} cx="20" cy="230" r="7" />
        <text className={s.label} x="20" y="44">
          브랜치 A ✓ 타입 검사
        </text>
        <text className={s.label} x="20" y="272">
          브랜치 B ✓ 타입 검사
        </text>
        <g className={s.gate}>
          <rect x="326" y="104" width="28" height="92" rx="4" />
          <text className={s.label} x="340" y="88" textAnchor="middle">
            MR 검사
          </text>
          <text className={s.gateResult} x="340" y="222" textAnchor="middle">
            {beat === "caught" ? "✕ 여기서 발견" : beat === "passed" ? "✓ 고친 뒤 통과" : ""}
          </text>
        </g>
        <circle className={s.endNode} cx="560" cy="150" r="11" />
        <text className={s.label} x="580" y="122" textAnchor="end">
          develop
        </text>
        <text className={s.result} x="580" y="190" textAnchor="end">
          {beat === "broken" ? "✕ 빌드 실패, 배포 중단" : beat === "passed" ? "✓ 정상 배포" : ""}
        </text>
      </svg>
    </div>
  );
}

/* ───────────── 05 다시 쓴 이력서 ───────────── */

function SceneEnd() {
  return (
    <div className={s.finale}>
      <p className={s.eyebrow}>다시 쓴 이력서</p>
      <h2 id="story-end" className={s.title}>
        {site.headline}
      </h2>
      <MetricList
        inline
        items={[
          { label: "장비 1개 클릭당 render 호출", before: "2,340회", after: "1회" },
          { label: "저장 실패율", before: "18%", after: "2%" },
          { label: "MR 검사 시간 (도입 직후)", before: "약 11분", after: "약 5분" },
        ]}
      />
      <p className={s.caption}>
        측정 조건과 해석 범위는 사례마다 적어 두었습니다. <Link href="/work/plotplan/#render">render 호출</Link> ·{" "}
        <Link href="/work/miridih/">저장 실패율</Link> · <Link href="/work/plotplan/#lead">MR 검사</Link>
      </p>
      <div className={s.actions}>
        <Link href="/" className={buttonClass("primary")}>
          이력서 전체 보기 <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

const SCENE_COMPONENTS: Record<(typeof SCENES)[number]["id"], (p: SceneProps) => ReactNode> = {
  boring: SceneBoring,
  render: SceneRender,
  save: SceneSave,
  merge: SceneMerge,
  end: SceneEnd,
};

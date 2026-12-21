"use client";

import { useEffect } from "react";
import fontStats from "@/app/fonts/subset-stats.json";
import { site } from "@/content/profile";
import { editor } from "@/features/editor/store";
import { rain, stopRain } from "./rain";

// 콘솔 배경은 브라우저 테마를 따르므로 본문은 기본 색을 두고, 강조에만 양쪽 테마에서 읽히는 파랑
const TITLE = "font: 700 18px/1.8 Pretendard, sans-serif; color: #4C74FF";
const BODY = "font: 400 13px/1.8 Pretendard, sans-serif";
const KEY = "font: 600 12px/1.8 ui-monospace, monospace; color: #4C74FF";

// 사이트 화면 어디에도 적지 않은 뒷이야기. 주소는 서식(%c) 밖의 별도 인자로 넘겨야 콘솔에서 링크가 됨
type Aside = { text: string; path?: string };
const asides = (mod: string): Aside[] => [
  { text: "아무 주소나 지어서 들어가 보세요. 404 페이지는 첫 화면 캔버스로 꾸몄어요.", path: "/404" },
  { text: "AI가 읽으라고 따로 써 둔 소개서도 있어요.", path: "/llms.txt" },
  { text: `${mod}P로 인쇄 미리보기를 열어 보세요. 메뉴는 빠지고 본문만 남아요.` },
  {
    text: `폰트에는 사이트에 실제로 쓰인 글자 ${fontStats.glyphs}자만 넣었어요. 그래서 ${fontStats.sourceKB.toLocaleString("ko-KR")}KB가 ${fontStats.subsetKB}KB로 줄었어요. 글이 바뀌면 빌드할 때 다시 뽑아요.`,
  },
];

type ConsoleWindow = typeof window & {
  __greeted?: boolean;
  hello?: () => void;
  shuffle?: () => void;
  btw?: () => void;
  rain?: (() => void) & { stop: () => void };
};

/**
 * 명령의 응답. 문자열을 return하면 콘솔이 코드 값(따옴표와 문자열 색)으로 보여 주므로 log로 출력.
 * 콘솔은 함수의 반환값을 항상 한 줄 더 찍어서 그 아래 undefined는 남음
 */
const say = (text: string) => console.log(`%c${text}`, BODY);

/** 개발자 도구를 연 사람에게만 보이는 인사. 흩어지지 않도록 한 번의 log로 출력 */
export function ConsoleGreeting() {
  useEffect(() => {
    const w = window as ConsoleWindow;
    if (w.__greeted) return;
    w.__greeted = true;

    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    const undo = mac ? "⌘Z" : "Ctrl+Z";
    const btwList = asides(mac ? "⌘" : "Ctrl+");

    // 사이트 화면에 이미 있는 안내(단축키, 실험실, 소스)는 빼고 콘솔에서만 쓸 수 있는 것만
    const commands: [string, string][] = [
      ["hello()", "메일 쓰기. 커피챗도 버그 제보도 환영해요"],
      ["shuffle()", `첫 화면 도형 뒤섞기. ${undo}로 되돌려요`],
      ["btw()", "사이트 뒷이야기 하나씩 듣기"],
      ["rain()", "화면에 공 쏟기. 할수록 늘어나고 rain.stop()으로 치워요"],
    ];
    const width = Math.max(...commands.map(([name]) => name.length)) + 2;
    const lines: [string, string][] = [
      ["%c안녕하세요 👋 콘솔까지 열어 보셨네요\n\n", TITLE],
      ...commands.flatMap(([name, desc], i): [string, string][] => [
        [`%c${name.padEnd(width)}`, KEY],
        [`%c${desc}${i < commands.length - 1 ? "\n" : ""}`, BODY],
      ]),
    ];
    console.log(lines.map(([text]) => text).join(""), ...lines.map(([, style]) => style));

    w.hello = () => {
      window.location.href = `mailto:${site.email}?subject=${encodeURIComponent("콘솔 보고 연락드려요")}`;
      say("메일 창을 열었어요. 금방 답장할게요 :D");
    };

    w.shuffle = () => {
      if (window.location.pathname !== "/") {
        // 주소는 서식(%c) 밖의 별도 인자로 넘겨야 콘솔에서 링크가 됨
        console.log("%c도형은 첫 화면에 있어요. 여기로 가서 shuffle()을 다시 실행해 보세요.", BODY, new URL("/", window.location.origin).href);
        return;
      }
      // 에디터가 화면 밖이면 섞이는 걸 볼 수 있도록 맨 위로
      const board = document.querySelector('[aria-label^="도형 편집 캔버스"]')?.getBoundingClientRect();
      if (board && (board.bottom < board.height / 2 || board.top > window.innerHeight - board.height / 2)) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }
      editor.shuffle();
      say(`섞었어요. ${undo} 한 번이면 제자리예요.`);
    };

    w.rain = Object.assign(
      () => {
        if (rain()) say("후두두두. 또 실행하면 더 쏟아져요. 치울 땐 rain.stop()");
        else say("공이 꽉 찼어요. rain.stop()으로 치운 다음 다시 해 보세요.");
      },
      {
        stop: () => {
          say(stopRain() ? "다 치웠어요." : "치울 공이 없어요. rain()부터 해 보세요.");
        },
      },
    );

    let btwIndex = 0;
    w.btw = () => {
      const i = btwIndex % btwList.length;
      btwIndex += 1;
      const { text, path } = btwList[i];
      const count = `(${i + 1}/${btwList.length})`;
      if (path) console.log(`%c${text} ${count}`, BODY, new URL(path, window.location.origin).href);
      else say(`${text} ${count}`);
    };
  }, []);
  return null;
}

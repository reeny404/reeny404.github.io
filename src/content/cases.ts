/** note: 수치 이름 옆 i 아이콘에 hover하거나 포커스하면 보이는 해석 범위 */
export type Metric = { label: string; before: string; after: string; note?: { label: string; text: string } };

export type CaseSummary = {
  slug: "plotplan" | "chipnsoda" | "miridih";
  index: string;
  title: string;
  context: string;
  headline: string;
  summary: string[];
  description: string;
  metrics?: Metric[];
  tags?: string[];
  /** 같은 사례 안의 장(chapter)으로 연결 */
  anchor?: string;
  linkLabel: string;
};

/** published, modified: 사례 페이지의 JSON-LD, og:article 시간, sitemap lastModified에 쓰임. 본문을 고치면 modified도 갱신 */
export const caseStudies = {
  plotplan: {
    title: "PlotPlan 에디터 V2",
    published: "2026-10-15",
    modified: "2026-12-21",
    description:
      "D3/SVG 에디터를 React + Konva로 재설계하며 document store와 command 구조, 좌표 계산과 저장 경로를 정리하고 재작성 후 회귀를 측정해 복구한 사례.",
  },
  chipnsoda: {
    title: "ChipNSoDA 실시간 작업 상태",
    published: "2026-10-15",
    modified: "2026-10-19",
    description: "AI 반도체 Floor Plan 설계 도구에서 REST 이력과 WebSocket 실시간 데이터를 하나의 화면 상태로 연결한 사례.",
  },
  miridih: {
    title: "미리캔버스 저장과 결제 안정화",
    published: "2026-10-15",
    modified: "2026-10-19",
    description: "웹 디자인 도구 미리캔버스의 저장 실패와 초기 로딩, 결제 데이터 유실을 개선한 사례.",
  },
} as const;

export const selectedWork: CaseSummary[] = [
  {
    slug: "plotplan",
    index: "01",
    title: caseStudies.plotplan.title,
    context: "애자일소다 PlotPlan · 2026.03 ~ 2026.10",
    headline: "데이터와 화면, 저장을 나눠 다시 만든 에디터",
    summary: [
      "드래그와 패널 입력의 좌표 계산이 서로 다르던 D3 에디터를 React + Konva로 재작성",
      "드래그로 옮기든 패널에 입력하든 같은 계산을 거치도록 모든 변경을 command로 처리, 실행 취소도 같은 command로 해결",
      "Canvas 객체가 저장 데이터에 섞이지 않도록 편집 데이터는 store에만 두고 화면은 store 값으로 그리도록 분리",
    ],
    description: caseStudies.plotplan.description,
    metrics: [
      { label: "장비 1개 클릭당 CanvasNode render 호출", before: "2,340회", after: "1회" },
      { label: "V2 초기 로드 CLS", before: "0.168", after: "0.003" },
      { label: "장비 768개, 끌기 시작할 때 가장 긴 프레임", before: "191.7ms", after: "83.4ms" },
    ],
    linkLabel: "PlotPlan 에디터 V2 사례",
  },
  {
    slug: "plotplan",
    anchor: "drawing-recognition",
    index: "02",
    title: "도면 인식 API 명세 제안",
    context: "애자일소다 PlotPlan · 2026.09 ~ 2026.10",
    headline: "BE API가 정해지기 전 요청, 응답과 진행률 명세를 제안하고 도면 인식 화면 흐름 개발",
    summary: [
      "같은 형태의 MSW mock으로 업로드부터 캔버스 반영까지 선개발",
      "인식 좌표와 사용자 배치 좌표를 어디서 갱신할지 BE, AI 담당자와 정리",
      "확정된 명세로 연결부를 바꾼 뒤 실서버 테스트에서 나온 저장 409 충돌과 인식 회전 반영 처리",
    ],
    description: "",
    tags: ["MSW", "WebSocket"],
    linkLabel: "도면 인식 API 명세 제안",
  },
  {
    slug: "plotplan",
    anchor: "lead",
    index: "03",
    title: "Frontend Lead",
    context: "애자일소다 Frontend Lead · 2026.01 ~ 현재",
    headline: "개발 규칙을 문서와 자동 검사에 함께 반영",
    summary: [
      "각자 통과한 두 브랜치가 합쳐진 develop에서만 빌드가 깨지던 문제를 대상 브랜치에 머지한 결과로 검사하는 MR CI로 차단",
      "검사가 다시 약 8분으로 늘자 job 로그로 runner 몫과 코드 몫을 나눈 뒤 DOM이 필요 없는 테스트를 node 환경으로 옮겨 CI unit 232초 → 185초",
      "응답 키 변경이 타입 검사와 테스트를 모두 통과해 화면 전체 오류로 이어진 원인을 찾고 zod로 화면이 읽는 필드만 응답 검사",
      "파일 종류별 폴더의 757개 파일을 FSD 레이어로 옮기고 레이어 경계와 순환 import를 ESLint로 차단",
      "FE 3인 팀의 설계와 코드 리뷰, 인턴 교육, 채용 면접",
    ],
    description: "",
    metrics: [
      {
        label: "MR 검사 시간 (도입 직후)",
        before: "약 11분",
        after: "약 5분",
        note: {
          label: "해석 범위",
          text: "도입 직후에 잰 시간. 그 뒤 실행 환경이 느려지고 테스트도 늘어 다시 길어졌기 때문에 계속 이어진 개선으로 보지는 않음. 아래 CI unit 시간은 시점마다 job을 한 번씩만 재서 비교함.",
        },
      },
      { label: "CI unit 테스트 (환경 분리 전후)", before: "232초", after: "185초" },
      { label: "레이어 밖 에디터 코드 import", before: "69곳", after: "0곳" },
    ],
    tags: ["GitLab CI", "zod", "ESLint", "FSD", "코드 리뷰"],
    linkLabel: "Frontend Lead 역할",
  },
  {
    slug: "chipnsoda",
    index: "04",
    title: caseStudies.chipnsoda.title,
    context: "애자일소다 ChipNSoDA · 2024.11 ~ 2025.04",
    headline: "REST 이력과 WebSocket 실시간 데이터를 하나의 화면 상태로 연결",
    summary: [
      "이미 쌓인 학습 기록은 REST, 이후 데이터는 WebSocket으로 받아 하나의 그래프로 연결",
      "소켓 연결 전 구독 요청은 대기, 버전을 바꾸면 이전 버전 데이터 초기화",
    ],
    description: caseStudies.chipnsoda.description,
    tags: ["STOMP/SockJS", "TanStack Query", "WebSocket"],
    linkLabel: "ChipNSoDA 사례",
  },
  {
    slug: "miridih",
    index: "05",
    title: caseStudies.miridih.title,
    context: "미리디 미리캔버스 · 2016.11 ~ 2021.03",
    headline: "무한 로딩으로 나타나던 저장 실패 분석과 결제 상태의 DB 중심 전환",
    summary: [
      "무한 로딩 끝에 실패하던 저장을 단계별로 나누고 이벤트 로그로 실패 지점 추적",
      "세션에 의존하던 결제 정보를 DB 기준으로 재설계하고 A/B 분기로 점진 전환",
    ],
    description: caseStudies.miridih.description,
    metrics: [
      { label: "저장 실패율", before: "18%", after: "2%" },
      { label: "초기 로딩", before: "19초", after: "4초" },
      { label: "결제 데이터 유실", before: "월 12건", after: "0건" },
    ],
    linkLabel: "미리디 사례",
  },
];

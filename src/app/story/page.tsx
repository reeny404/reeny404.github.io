import type { Metadata } from "next";
import { Story } from "@/features/story/Story";

const description = "지루한 이력서 한 장에서 시작해 수치 세 개를 장면으로 보여 주는 짧은 소개";

export const metadata: Metadata = {
  title: "지루하지 않은 이력서",
  description,
  alternates: { canonical: "/story/" },
  openGraph: { title: "지루하지 않은 이력서", description, url: "/story/", images: ["/og.png"] },
};

export default function StoryPage() {
  return <Story />;
}

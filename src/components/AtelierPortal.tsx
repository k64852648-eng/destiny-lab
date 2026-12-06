import React from 'react';
import { Sparkles, Compass, Moon, HeartHandshake, BookOpen, ArrowUpRight } from 'lucide-react';
import { ServiceTabId } from '../types';

interface Props {
  onSelectService: (tab: ServiceTabId) => void;
  archiveCount: number;
}

const PORTAL_SERVICES: {
  id: ServiceTabId;
  roman: string;
  label: string;
  english: string;
  description: string;
  tag: string;
  icon: React.ElementType;
  featured?: boolean;
}[] = [
  {
    id: 'tarot',
    roman: 'I',
    label: '타로 리딩',
    english: 'ARCANA TAROT',
    description: '22장의 메이저 아르카나를 직접 펼치고, 지금 마음속 깊은 질문에 대한 AI 심층 해석을 받아봅니다.',
    tag: '추천 질문 가이드 · 3카드 스프레드',
    icon: Sparkles,
    featured: true,
  },
  {
    id: 'saju',
    roman: 'II',
    label: '사주 명식',
    english: 'FOUR PILLARS & AI',
    description: '만세력 절기·진태양시로 산출한 사주 원국과 오행을 바탕으로 6가지 삶의 영역을 정밀하게 풀이합니다.',
    tag: '만세력 원국표 · AI 6대 종합 해석',
    icon: Compass,
    featured: true,
  },
  {
    id: 'today',
    roman: 'III',
    label: '오늘의 별',
    english: 'CELESTIAL DAILY',
    description: '오늘 밤하늘의 천체 궤도가 전하는 일간 운세 메시지와 행운의 빛깔, 숫자를 확인합니다.',
    tag: '일간 천체 리포트 · 행운 오브제',
    icon: Moon,
  },
  {
    id: 'affinity',
    roman: 'IV',
    label: '인연의 별',
    english: 'STELLAR AFFINITY',
    description: '두 사람이 타고난 별의 흐름과 관계의 조화 지수를 살피고, 더 깊어지기 위한 조언을 건넵니다.',
    tag: '연인 · 친구 · 동료 궁합 분석',
    icon: HeartHandshake,
  },
  {
    id: 'archive',
    roman: 'V',
    label: '나의 서재',
    english: 'PRIVATE ARCHIVE',
    description: '그동안 마주했던 타로 리딩과 사주 명식, 별빛의 기록들을 한곳에 고이 보관하고 다시 꺼내 봅니다.',
    tag: '개인 운명 기록 보관함',
    icon: BookOpen,
  },
];

export const AtelierPortal: React.FC<Props> = ({ onSelectService, archiveCount }) => {
  return (
    <div className="py-6 md:py-12 space-y-12 animate-fade-up">
      {/* 중앙 히어로 엠블럼 & 타이틀 */}
      <section className="text-center max-w-2xl mx-auto space-y-5 relative">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-gold-400/30 bg-obsidian-900/80 text-[11px] font-display tracking-[0.28em] text-gold-300 uppercase">
          <span>✦</span>
          <span>PRIVATE CELESTIAL ATELIER</span>
          <span>✦</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-semibold tracking-tight champagne-gold-text leading-tight">
          운명상점
        </h1>
        <p className="font-display text-xs sm:text-sm tracking-[0.35em] text-gold-300/75 uppercase">
          DESTINY LAB · TAROT &amp; MYEONGRI SALON
        </p>

        <div className="gold-divider w-48 mx-auto my-2" />

        <p className="text-sm sm:text-base text-slate-300/90 font-light leading-relaxed max-w-lg mx-auto">
          고요한 밤의 서재에서 당신만의 별자리와 명식을 마주하는 시간.
          <br className="hidden sm:inline" />
          오늘 가장 마음이 머무는 공간을 선택해 주세요.
        </p>
      </section>

      {/* 상단 주요 2개 살롱 카드 (타로 리딩 / 사주 명식) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PORTAL_SERVICES.filter((s) => s.featured).map((service) => {
          const Icon = service.icon;
          return (
            <button
              key={service.id}
              onClick={() => onSelectService(service.id)}
              className="group text-left luxury-panel ornate-frame luxury-card-hover rounded-2xl p-7 sm:p-9 flex flex-col justify-between min-h-[260px] relative overflow-hidden"
            >
              {/* 배경 은은한 오라 */}
              <div className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-gold-400/10 blur-2xl group-hover:bg-gold-400/20 transition-all duration-500" />

              <div className="space-y-4 relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-display text-xs tracking-[0.2em] text-gold-300/80 border border-gold-400/30 px-2.5 py-1 rounded">
                      CHAPTER {service.roman}
                    </span>
                    <span className="font-display text-[11px] tracking-[0.25em] text-slate-400 uppercase">
                      {service.english}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-full border border-gold-400/35 bg-obsidian-950/80 flex items-center justify-center group-hover:border-gold-300 group-hover:scale-105 transition">
                    <Icon className="w-4 h-4 text-gold-300" />
                  </div>
                </div>

                <div className="pt-2">
                  <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-[#FBF7EE] group-hover:text-gold-200 transition">
                    {service.label}
                  </h2>
                  <p className="text-sm text-slate-300/90 leading-relaxed mt-3 font-light">
                    {service.description}
                  </p>
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-gold-400/15 flex items-center justify-between relative z-10">
                <span className="text-xs text-gold-300/85">{service.tag}</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-gold-200 group-hover:translate-x-1 transition">
                  입장하기 <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* 하단 3개 살롱 카드 (오늘의 별 / 인연의 별 / 나의 서재) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {PORTAL_SERVICES.filter((s) => !s.featured).map((service) => {
          const Icon = service.icon;
          return (
            <button
              key={service.id}
              onClick={() => onSelectService(service.id)}
              className="group text-left luxury-panel ornate-frame luxury-card-hover rounded-2xl p-6 flex flex-col justify-between min-h-[210px] relative overflow-hidden"
            >
              <div className="space-y-3 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] tracking-[0.22em] text-gold-300/75 uppercase">
                    {service.roman}. {service.english}
                  </span>
                  <div className="w-9 h-9 rounded-full border border-gold-400/30 bg-obsidian-950/75 flex items-center justify-center group-hover:border-gold-300 transition">
                    <Icon className="w-4 h-4 text-gold-300" />
                  </div>
                </div>

                <h3 className="text-xl font-serif font-semibold text-[#FBF7EE] group-hover:text-gold-200 transition pt-1">
                  {service.label}
                  {service.id === 'archive' && archiveCount > 0 && (
                    <span className="ml-2 text-xs font-sans font-normal px-2 py-0.5 rounded-full bg-gold-400/15 text-gold-300 border border-gold-400/30">
                      {archiveCount}
                    </span>
                  )}
                </h3>

                <p className="text-xs sm:text-sm text-slate-300/85 leading-relaxed font-light">
                  {service.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-gold-400/10 flex items-center justify-between relative z-10">
                <span className="text-[11px] text-slate-400">{service.tag}</span>
                <ArrowUpRight className="w-4 h-4 text-gold-300/70 group-hover:text-gold-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};

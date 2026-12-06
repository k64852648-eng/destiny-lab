import React, { useState } from 'react';
import {
  Sparkles,
  Compass,
  UserCheck,
  Scale,
  Users,
  Briefcase,
  Heart,
  CalendarRange,
  BookmarkCheck,
  Loader2,
  Info,
} from 'lucide-react';
import { ArchiveItem, SajuAIInterpretation, SajuChartResult, SajuPillar } from '../types';

interface Props {
  onSaveArchive: (item: ArchiveItem) => void;
}

const CITIES = [
  { name: '서울 · 경기 (127.0°E)', lon: 127.0 },
  { name: '대전 · 충남 (127.4°E)', lon: 127.4 },
  { name: '전주 · 전남·구례 (127.2°E)', lon: 127.2 },
  { name: '대구 · 경북 (128.6°E)', lon: 128.6 },
  { name: '부산 · 경남 (129.0°E)', lon: 129.0 },
  { name: '광주 (126.9°E)', lon: 126.9 },
  { name: '제주 (126.5°E)', lon: 126.5 },
];

const ELEMENT_COLORS: Record<string, { bg: string; text: string; border: string; bar: string }> = {
  '목': { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/40', bar: 'bg-emerald-400' },
  '화': { bg: 'bg-rose-500/15', text: 'text-rose-300', border: 'border-rose-500/40', bar: 'bg-rose-400' },
  '토': { bg: 'bg-amber-500/15', text: 'text-amber-300', border: 'border-amber-500/40', bar: 'bg-amber-400' },
  '금': { bg: 'bg-slate-300/15', text: 'text-slate-200', border: 'border-slate-400/40', bar: 'bg-slate-200' },
  '수': { bg: 'bg-sky-500/15', text: 'text-sky-300', border: 'border-sky-500/40', bar: 'bg-sky-400' },
};

const ELEMENT_DESCRIPTIONS: Record<string, { hanja: string; title: string; keyword: string; desc: string }> = {
  '목': {
    hanja: '木',
    title: '목 (나무)',
    keyword: '시작 · 성장 · 기획',
    desc: '새싹과 나무처럼 뻗어 나가는 기운으로, 새로운 일을 시작하는 힘과 추진력, 성장 욕구를 뜻합니다.',
  },
  '화': {
    hanja: '火',
    title: '화 (불)',
    keyword: '표현 · 열정 · 확산',
    desc: '태양과 불빛처럼 에너지를 밖으로 드러내는 기운으로, 표현력, 활동성, 주목도와 몰입력을 나타냅니다.',
  },
  '토': {
    hanja: '土',
    title: '토 (흙·산)',
    keyword: '중심 · 신뢰 · 포용',
    desc: '넓은 대지와 산처럼 중심을 잡아주는 기운으로, 중재력, 현실 감각, 안정감과 믿음을 의미합니다.',
  },
  '금': {
    hanja: '金',
    title: '금 (쇠·보석)',
    keyword: '결단 · 기준 · 정리',
    desc: '단단한 금속과 보석처럼 맺고 끊는 기운으로, 판단력, 원칙, 책임감과 마무리 힘을 보여줍니다.',
  },
  '수': {
    hanja: '水',
    title: '수 (물)',
    keyword: '지혜 · 유연함 · 흐름',
    desc: '흐르는 물처럼 스며드는 기운으로, 통찰력, 적응력, 깊이 있는 사고와 소통 흐름을 뜻합니다.',
  },
};

const splitIntoShortBlocks = (text?: string): string[] => {
  if (!text) return [];
  const sentences = text
    .split(/(?<=[.!?다요])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 2) return sentences;

  const blocks: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    blocks.push(sentences.slice(i, i + 2).join(' '));
  }
  return blocks;
};

const extractOneLineSummary = (text?: string): string => {
  if (!text) return '';
  const sentences = text
    .split(/(?<=[.!?다요])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) return text.trim();
  if (sentences.length === 1) return sentences[0];
  return sentences[sentences.length - 1];
};

export const SajuAnalysis: React.FC<Props> = ({ onSaveArchive }) => {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'여성' | '남성'>('여성');
  const [calendarType, setCalendarType] = useState<'solar' | 'lunar'>('solar');
  const [isLeapMonth, setIsLeapMonth] = useState(false);
  const [year, setYear] = useState(2003);
  const [month, setMonth] = useState(5);
  const [day, setDay] = useState(15);
  const [hour, setHour] = useState(10);
  const [minute, setMinute] = useState(30);
  const [unknownTime, setUnknownTime] = useState(false);
  const [longitude, setLongitude] = useState(127.0);
  const [yajaMode, setYajaMode] = useState<'night' | 'nextDay'>('night');

  const [loading, setLoading] = useState(false);
  const [chart, setChart] = useState<SajuChartResult | null>(null);
  const [interpretation, setInterpretation] = useState<SajuAIInterpretation | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    setNotice(null);

    try {
      const res = await fetch('/api/saju/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || '방문자',
          gender,
          calendarType,
          isLeapMonth,
          year,
          month,
          day,
          hour,
          minute,
          unknownTime,
          longitude,
          yajaMode,
        }),
      });
      const data = await res.json();
      if (data.chart) setChart(data.chart);
      if (data.interpretation) setInterpretation(data.interpretation);
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!chart || !interpretation) return;
    onSaveArchive({
      id: `saju-${Date.now()}`,
      type: 'saju',
      title: `사주 명식 · ${name.trim() || '방문자'} (${chart.dayMaster})`,
      subtitle: `${chart.solarDate} · 공망 ${chart.gongmang}`,
      createdAt: new Date().toLocaleString('ko-KR'),
      summary: interpretation.innatePersonality,
      details: { chart, interpretation },
    });
    setSaved(true);
  };

  const renderPillarCard = (pillar: SajuPillar | null, title: string) => {
    if (!pillar) {
      return (
        <div className="bg-obsidian-950/70 border border-dashed border-slate-700 rounded-xl p-4 flex flex-col items-center justify-center text-center min-h-[195px]">
          <span className="text-xs text-slate-400 mb-2">{title}</span>
          <span className="text-sm text-slate-500 font-serif">출생시간 미상</span>
          <span className="text-[11px] text-slate-600 mt-1">시주 제외 분석</span>
        </div>
      );
    }

    const stemStyle = ELEMENT_COLORS[pillar.stemElement] || ELEMENT_COLORS['토'];
    const branchStyle = ELEMENT_COLORS[pillar.branchElement] || ELEMENT_COLORS['토'];

    return (
      <div className="bg-obsidian-950/85 border border-gold-400/25 rounded-xl p-4 flex flex-col items-center text-center space-y-2.5">
        <span className="text-xs text-gold-300/90 font-medium">{title}</span>
        <span className="text-[11px] px-2.5 py-0.5 rounded bg-gold-400/10 text-gold-200 border border-gold-400/20">
          {pillar.stemTenGod}
        </span>

        <div className={`w-16 h-16 rounded-xl border ${stemStyle.border} ${stemStyle.bg} flex flex-col items-center justify-center`}>
          <span className={`text-2xl font-serif font-bold ${stemStyle.text}`}>{pillar.stemHanja}</span>
          <span className="text-[11px] text-slate-300">{pillar.stem}({pillar.stemElement})</span>
        </div>

        <div className={`w-16 h-16 rounded-xl border ${branchStyle.border} ${branchStyle.bg} flex flex-col items-center justify-center`}>
          <span className={`text-2xl font-serif font-bold ${branchStyle.text}`}>{pillar.branchHanja}</span>
          <span className="text-[11px] text-slate-300">{pillar.branch}({pillar.branchElement})</span>
        </div>

        <span className="text-[11px] px-2.5 py-0.5 rounded bg-slate-800/80 text-slate-300">
          {pillar.branchTenGod}
        </span>
      </div>
    );
  };

  const interpretationCards = interpretation
    ? [
        { num: '01', title: '타고난 성향', subtitle: '일간과 오행을 바탕으로 본 성격과 기본 기질', icon: UserCheck, content: interpretation.innatePersonality },
        { num: '02', title: '강점과 보완할 점', subtitle: '오행의 균형과 명식의 특징을 바탕으로 본 장점과 주의점', icon: Scale, content: interpretation.strengthsAndImprovements },
        { num: '03', title: '인간관계 성향', subtitle: '대인관계에서 나타날 수 있는 소통 방식과 관계 특성', icon: Users, content: interpretation.relationships },
        { num: '04', title: '직업 및 진로 성향', subtitle: '명식의 특징을 참고한 업무 환경과 진로 방향', icon: Briefcase, content: interpretation.careerAndPath },
        { num: '05', title: '연애 성향', subtitle: '애정 표현과 관계에서의 성향', icon: Heart, content: interpretation.loveStyle },
        { num: '06', title: '2026년 운세', subtitle: '올해의 흐름과 주의할 점, 참고할 만한 방향', icon: CalendarRange, content: interpretation.yearlyFortune2026 },
      ]
    : [];

  return (
    <div className="space-y-6 animate-fade-up">
      <form onSubmit={handleAnalyze} className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 space-y-6">
        <div className="border-b border-gold-400/15 pb-5">
          <p className="font-display text-xs tracking-[0.28em] text-gold-300 uppercase mb-1.5">MANSERYEOK &amp; AI MYEONGRI</p>
          <h2 className="text-2xl md:text-3xl font-serif font-semibold text-[#FBF7EE]">정밀 사주 명식 &amp; AI 종합 해석</h2>
          <p className="text-xs text-slate-400 mt-1.5">
            만세력 엔진으로 연주·월주·일주·시주와 오행을 정확히 산출한 뒤, 확정된 명식을 바탕으로 AI가 6가지 영역을 해석합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">이름 (또는 호칭)</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 지민"
              className="w-full bg-obsidian-950/90 border border-gold-400/25 rounded-xl px-3.5 py-2.5 text-sm text-[#F5F0E6] focus:outline-none focus:border-gold-300"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">성별</label>
            <div className="grid grid-cols-2 gap-2">
              {(['여성', '남성'] as const).map((g) => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setGender(g)}
                  className={`py-2.5 rounded-xl text-sm border transition ${
                    gender === g
                      ? 'bg-gold-400/20 border-gold-300 text-gold-200 font-medium'
                      : 'bg-obsidian-950/70 border-slate-800 text-slate-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">양력 / 음력</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { setCalendarType('solar'); setIsLeapMonth(false); }}
                className={`flex-1 py-2.5 rounded-xl text-sm border transition ${
                  calendarType === 'solar'
                    ? 'bg-gold-400/20 border-gold-300 text-gold-200 font-medium'
                    : 'bg-obsidian-950/70 border-slate-800 text-slate-400'
                }`}
              >
                양력
              </button>
              <button
                type="button"
                onClick={() => setCalendarType('lunar')}
                className={`flex-1 py-2.5 rounded-xl text-sm border transition ${
                  calendarType === 'lunar'
                    ? 'bg-gold-400/20 border-gold-300 text-gold-200 font-medium'
                    : 'bg-obsidian-950/70 border-slate-800 text-slate-400'
                }`}
              >
                음력
              </button>
              {calendarType === 'lunar' && (
                <label className="flex items-center gap-1.5 text-xs text-gold-200 pl-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLeapMonth}
                    onChange={(e) => setIsLeapMonth(e.target.checked)}
                    className="accent-[#CFA849]"
                  />
                  윤달
                </label>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">출생 연도</label>
            <input type="number" min={1920} max={2026} value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full bg-obsidian-950/90 border border-gold-400/25 rounded-xl px-3 py-2 text-sm text-[#F5F0E6]" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">월</label>
            <input type="number" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-full bg-obsidian-950/90 border border-gold-400/25 rounded-xl px-3 py-2 text-sm text-[#F5F0E6]" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">일</label>
            <input type="number" min={1} max={31} value={day} onChange={(e) => setDay(Number(e.target.value))} className="w-full bg-obsidian-950/90 border border-gold-400/25 rounded-xl px-3 py-2 text-sm text-[#F5F0E6]" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">시 (0~23)</label>
            <input type="number" min={0} max={23} disabled={unknownTime} value={hour} onChange={(e) => setHour(Number(e.target.value))} className="w-full bg-obsidian-950/90 border border-gold-400/25 rounded-xl px-3 py-2 text-sm text-[#F5F0E6] disabled:opacity-40" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">분 (0~59)</label>
            <input type="number" min={0} max={59} disabled={unknownTime} value={minute} onChange={(e) => setMinute(Number(e.target.value))} className="w-full bg-obsidian-950/90 border border-gold-400/25 rounded-xl px-3 py-2 text-sm text-[#F5F0E6] disabled:opacity-40" />
          </div>
        </div>

        <div className="bg-obsidian-950/65 border border-gold-400/15 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <label className="flex items-center gap-2 text-sm text-gold-200 cursor-pointer">
            <input type="checkbox" checked={unknownTime} onChange={(e) => setUnknownTime(e.target.checked)} className="w-4 h-4 accent-[#CFA849]" />
            <span>출생 시간을 모릅니다 (시주를 제외하고 3기둥으로 해석)</span>
          </label>

          {!unknownTime && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">진태양시 기준:</span>
                <select value={longitude} onChange={(e) => setLongitude(Number(e.target.value))} className="bg-obsidian-900 border border-gold-400/25 rounded-lg px-2.5 py-1.5 text-gold-200">
                  {CITIES.map((c) => (<option key={c.name} value={c.lon}>{c.name}</option>))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">자시 기준:</span>
                <select value={yajaMode} onChange={(e) => setYajaMode(e.target.value as 'night' | 'nextDay')} className="bg-obsidian-900 border border-gold-400/25 rounded-lg px-2.5 py-1.5 text-gold-200">
                  <option value="night">야자시 (당일 일주 유지)</option>
                  <option value="nextDay">조자시 (익일 일주 적용)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#E5C675] to-[#B88E32] text-obsidian-950 font-semibold text-sm shadow-[0_8px_28px_rgba(207,168,73,0.28)] hover:brightness-110 transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? '만세력 산출 및 AI 종합 해석 생성 중...' : '사주 명식 산출 및 AI 종합 해석 보기'}
        </button>
      </form>

      {chart && (
        <div className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gold-400/15 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-gold-300">
                <Compass className="w-3.5 h-3.5" />
                <span>{chart.engineUsed}</span>
              </div>
              <h3 className="text-xl font-serif text-[#FBF7EE] mt-1">
                {name || '방문자'}님의 사주 명식 · 일간 <span className="text-gold-300">{chart.dayMaster}</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                양력 {chart.solarDate} · {chart.trueSolarTime} · 공망: {chart.gongmang}
              </p>
            </div>

            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-400/15 hover:bg-gold-400/25 border border-gold-400/40 text-gold-200 text-xs font-medium transition self-start"
            >
              <BookmarkCheck className="w-4 h-4" />
              {saved ? '나의 서재에 저장됨' : '사주 분석 결과 저장'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            {renderPillarCard(chart.pillars.hour, '시주 (말년·자식)')}
            {renderPillarCard(chart.pillars.day, '일주 (나·배우자)')}
            {renderPillarCard(chart.pillars.month, '월주 (청년·사회)')}
            {renderPillarCard(chart.pillars.year, '연주 (초년·조상)')}
          </div>

          <div className="bg-obsidian-950/75 border border-gold-400/15 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gold-200 font-medium">오행(五行) 분포 현황 (총 {chart.totalChars}글자 기준)</span>
              <span className="text-slate-400">목 · 화 · 토 · 금 · 수</span>
            </div>
            <div className="grid grid-cols-5 gap-2.5">
              {(['목', '화', '토', '금', '수'] as const).map((el) => {
                const count = chart.elements[el] || 0;
                const pct = Math.round((count / chart.totalChars) * 100);
                const style = ELEMENT_COLORS[el];
                return (
                  <div key={el} className="bg-obsidian-900/90 border border-slate-800 rounded-lg p-3 text-center space-y-1.5">
                    <div className={`text-sm font-bold ${style.text}`}>{el}</div>
                    <div className="text-lg font-serif text-[#FBF7EE]">{count}개</div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full ${style.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[10px] text-slate-400">{pct}%</div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-medium text-gold-200">오행(五行) 의미 한눈에 보기</span>
                <span className="text-[11px] text-slate-400">각 기운이 상징하는 성질과 역할</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {(['목', '화', '토', '금', '수'] as const).map((el) => {
                  const info = ELEMENT_DESCRIPTIONS[el];
                  const style = ELEMENT_COLORS[el];
                  const count = chart.elements[el] || 0;
                  return (
                    <div
                      key={el}
                      className="bg-obsidian-900/70 border border-slate-800/90 rounded-lg p-3 space-y-1.5 text-left"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`text-xs font-semibold ${style.text}`}>
                          {info.title} <span className="opacity-80">({info.hanja})</span>
                        </span>
                        <span className="text-[11px] text-slate-400">{count}개</span>
                      </div>
                      <div className="text-[11px] font-medium text-slate-200">{info.keyword}</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{info.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {interpretation && (
        <div className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 space-y-6 border-gold-300/45">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gold-400/15 pb-4">
            <div>
              <span className="font-display text-xs tracking-[0.25em] text-gold-300 uppercase">AI SAJU COMPREHENSIVE READING</span>
              <h3 className="text-2xl font-serif font-semibold text-[#FBF7EE] mt-0.5">AI 사주 종합 해석</h3>
            </div>
            <span className="text-xs text-slate-400">
              {chart?.unknownTime ? '※ 출생시간 미상으로 시주를 제외한 3기둥 기반 해석' : '※ 만세력 산출 4기둥·오행·십성 기반 맞춤 해석'}
            </span>
          </div>

          {notice && (
            <div className="flex items-start gap-2 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3.5 text-xs text-amber-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {interpretationCards.map((card) => {
              const Icon = card.icon;
              const blocks = splitIntoShortBlocks(card.content);
              const oneLine = extractOneLineSummary(card.content);

              return (
                <div
                  key={card.num}
                  className="luxury-card-hover bg-obsidian-950/75 border border-gold-400/20 rounded-xl p-5 flex flex-col justify-between space-y-3.5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-display font-bold px-2.5 py-1 rounded bg-gold-400/15 text-gold-300 border border-gold-400/30">
                          {card.num}
                        </span>
                        <div>
                          <h4 className="text-base font-serif font-semibold text-[#FBF7EE]">{card.title}</h4>
                          <p className="text-[11px] text-slate-400">{card.subtitle}</p>
                        </div>
                      </div>
                      <Icon className="w-4 h-4 text-gold-300/80 shrink-0 mt-1" />
                    </div>

                    <div className="space-y-2.5 pt-2.5 border-t border-slate-800/80">
                      {blocks.map((block, idx) => (
                        <p key={idx} className="text-sm text-slate-200 leading-7">
                          {block}
                        </p>
                      ))}
                    </div>
                  </div>

                  {oneLine && (
                    <div className="pt-2.5 border-t border-gold-400/15 text-xs sm:text-sm text-gold-100/95 leading-relaxed">
                      <span className="font-semibold text-gold-300 mr-1.5">한 줄 요약:</span>
                      <span>{oneLine}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-xs text-slate-400 text-center pt-2">
            ※ 본 사주 해석은 전통 명리학 원리를 바탕으로 한 자기 성찰 및 참고용 콘텐츠이며, 미래를 단정하는 예측이 아닙니다.
          </p>
        </div>
      )}
    </div>
  );
};
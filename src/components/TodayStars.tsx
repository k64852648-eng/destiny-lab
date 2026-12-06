import React, { useState } from 'react';
import { Sparkles, Compass, BookmarkCheck } from 'lucide-react';
import { ArchiveItem } from '../types';

interface Props {
  onSaveArchive: (item: ArchiveItem) => void;
}

const DAILY_MESSAGES = [
  {
    constellation: '초승달과 금성의 궤도',
    score: 92,
    headline: '차분히 쌓아온 진심이 자연스러운 기회로 이어지는 날',
    general:
      '서두르지 않아도 흐름이 당신의 편으로 기울고 있습니다. 오늘 마주하는 작은 대화나 우연한 제안 속에 다음 단계로 나아갈 힌트가 숨어 있습니다. 마음이 가는 방향을 믿고 차근히 한 걸음 내디뎌 보세요.',
    love:
      '상대의 말 이면에 담긴 배려를 발견하기 좋은 날입니다. 솔직하고 담백한 표현이 관계를 한층 따뜻하게 만듭니다.',
    wealth:
      '충동적인 지출보다 오래 사용할 가치 있는 것에 집중하면 만족도가 높아집니다. 작은 예산이라도 기준을 세워 써 보세요.',
    luckyColor: '샴페인 골드',
    luckyNumber: '7',
    luckyDirection: '남동쪽',
  },
  {
    constellation: '북극성과 수성의 교차점',
    score: 88,
    headline: '복잡했던 생각이 정돈되고 선명한 기준이 세워지는 날',
    general:
      '여러 갈래로 흩어져 있던 일정과 고민을 정리하기에 최적의 타이밍입니다. 우선순위를 세 가지만 정해 집중해 보세요. 생각이 맑아질수록 선택도 훨씬 가벼워집니다.',
    love:
      '가까운 사람과 일상의 소소한 기쁨을 나누며 안정감을 느끼게 됩니다. 무리한 기대보다 편안한 호흡을 챙겨 보세요.',
    wealth:
      '계획적인 관리가 빛을 발하며, 불필요한 고정 지출을 점검하기 좋습니다. 당장 필요한 것과 미룰 것을 가볍게 나눠 보세요.',
    luckyColor: '문라이트 실버',
    luckyNumber: '3',
    luckyDirection: '북서쪽',
  },
];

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

export const TodayStars: React.FC<Props> = ({ onSaveArchive }) => {
  const [birthDate, setBirthDate] = useState('2003-05-15');
  const [saved, setSaved] = useState(false);

  const today = new Date();
  const dateLabel = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
  const seed =
    (today.getDate() + birthDate.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) %
    DAILY_MESSAGES.length;
  const fortune = DAILY_MESSAGES[seed];

  const generalBlocks = splitIntoShortBlocks(fortune.general);
  const generalOneLine = extractOneLineSummary(fortune.general);
  const loveBlocks = splitIntoShortBlocks(fortune.love);
  const loveOneLine = extractOneLineSummary(fortune.love);
  const wealthBlocks = splitIntoShortBlocks(fortune.wealth);
  const wealthOneLine = extractOneLineSummary(fortune.wealth);

  const handleSave = () => {
    onSaveArchive({
      id: `today-${Date.now()}`,
      type: 'today',
      title: `오늘의 별 (${dateLabel})`,
      subtitle: fortune.constellation,
      createdAt: new Date().toLocaleString('ko-KR'),
      summary: fortune.headline,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gold-400/15 pb-6">
          <div>
            <p className="font-display text-xs tracking-[0.28em] text-gold-300 uppercase mb-1.5">
              TODAY&apos;S CELESTIAL MESSAGE
            </p>
            <h2 className="text-2xl md:text-3xl font-serif font-semibold text-[#FBF7EE]">
              {dateLabel}의 별자리 운세
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-400">기준 생년월일</label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="bg-obsidian-950/90 border border-gold-400/30 rounded-lg px-3 py-1.5 text-sm text-gold-200 focus:outline-none focus:border-gold-300"
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gold-400/10 border border-gold-400/30 text-gold-300 text-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {fortune.constellation} · 조화 지수 {fortune.score}점
              </span>
            </div>

            <h3 className="text-xl md:text-2xl font-serif text-gold-200 leading-relaxed">
              &ldquo;{fortune.headline}&rdquo;
            </h3>

            <div className="bg-obsidian-950/60 border border-gold-400/15 rounded-xl p-4 space-y-3">
              <div className="space-y-2">
                {generalBlocks.map((block, idx) => (
                  <p key={idx} className="text-slate-300 leading-7 text-sm">
                    {block}
                  </p>
                ))}
              </div>
              {generalOneLine && (
                <div className="pt-2 border-t border-slate-800/80 text-xs text-gold-100/95">
                  <span className="font-semibold text-gold-300 mr-1.5">오늘의 한 줄:</span>
                  <span>{generalOneLine}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="bg-obsidian-950/65 border border-gold-400/15 rounded-xl p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs text-gold-300 font-medium">인연 · 애정운</div>
                  {loveBlocks.map((block, idx) => (
                    <p key={idx} className="text-sm text-slate-300 leading-7">
                      {block}
                    </p>
                  ))}
                </div>
                {loveOneLine && (
                  <div className="pt-2 border-t border-slate-800/80 text-xs text-gold-100/90">
                    <span className="font-semibold text-gold-300 mr-1">포인트:</span>
                    <span>{loveOneLine}</span>
                  </div>
                )}
              </div>

              <div className="bg-obsidian-950/65 border border-gold-400/15 rounded-xl p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs text-gold-300 font-medium">재물 · 성취운</div>
                  {wealthBlocks.map((block, idx) => (
                    <p key={idx} className="text-sm text-slate-300 leading-7">
                      {block}
                    </p>
                  ))}
                </div>
                {wealthOneLine && (
                  <div className="pt-2 border-t border-slate-800/80 text-xs text-gold-100/90">
                    <span className="font-semibold text-gold-300 mr-1">포인트:</span>
                    <span>{wealthOneLine}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-obsidian-950/85 border border-gold-400/20 rounded-xl p-5 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center gap-2 text-gold-300 text-sm font-medium mb-4">
                <Compass className="w-4 h-4" />
                <span>오늘의 행운 오브제</span>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">행운의 빛깔</span>
                  <span className="text-gold-200 font-medium">{fortune.luckyColor}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">행운의 숫자</span>
                  <span className="text-gold-200 font-medium">{fortune.luckyNumber}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-400">길한 방위</span>
                  <span className="text-gold-200 font-medium">{fortune.luckyDirection}</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleSave}
              className="w-full py-2.5 px-4 rounded-xl bg-gold-400/15 hover:bg-gold-400/25 border border-gold-400/40 text-gold-200 text-sm font-medium transition flex items-center justify-center gap-2"
            >
              <BookmarkCheck className="w-4 h-4" />
              {saved ? '나의 서재에 기록되었습니다' : '오늘의 별 기록하기'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
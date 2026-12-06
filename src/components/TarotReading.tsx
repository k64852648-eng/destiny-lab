import React, { useState } from 'react';
import { Sparkles, RotateCcw, Eye, BookmarkCheck, Loader2, Compass, Layers } from 'lucide-react';
import { MAJOR_ARCANA, TarotCardData } from '../data/tarotCards';
import { ArchiveItem } from '../types';

interface Props {
  onSaveArchive: (item: ArchiveItem) => void;
}

interface DrawnCard extends TarotCardData {
  position: string;
  isReversed: boolean;
  flipped: boolean;
}

const CATEGORIES = ['연애 · 인연', '진로 · 학업', '금전 · 현실', '마음 · 인간관계'];
const SPREAD_POSITIONS = ['과거의 실마리', '현재의 중심', '다가올 흐름'];

const RECOMMENDED_QUESTIONS: Record<string, string[]> = {
  '연애 · 인연': [
    '다가오는 계절, 나에게 설레는 새로운 인연이 찾아올까요?',
    '지금 마음속에 두고 있는 그 사람과 한 걸음 더 가까워질 수 있을까요?',
    '현재 연애에서 내가 가장 신경 쓰고 조율해야 할 부분은 무엇인가요?',
    '상대방은 지금 나와의 관계를 어떤 마음으로 바라보고 있을까요?',
  ],
  '진로 · 학업': [
    '지금 준비하고 있는 진로와 시험 방향이 나에게 잘 맞을까요?',
    '곧 시작할 새로운 환경이나 프로젝트에서 좋은 성과를 거둘 수 있을까요?',
    '현재의 불안을 덜어내고 집중력을 높이기 위해 필요한 태도는 무엇인가요?',
    '올해 하반기 나에게 찾아올 가장 중요한 기회는 어떤 모습일까요?',
  ],
  '금전 · 현실': [
    '앞으로 3개월간 나의 금전 흐름과 소비 습관에서 주의할 점은 무엇인가요?',
    '지금 고민 중인 큰 지출이나 계약, 진행해도 괜찮은 타이밍일까요?',
    '재정적인 여유와 안정을 쌓기 위해 지금 시작하면 좋을 습관은 무엇인가요?',
    '예상치 못한 행운이나 보상이 들어올 가능성이 있을까요?',
  ],
  '마음 · 인간관계': [
    '최근 나를 지치게 만든 관계에서 마음을 지키는 현명한 거리는 어느 정도일까요?',
    '주변 사람들과 더 깊은 신뢰를 쌓기 위해 내가 먼저 건네야 할 태도는 무엇인가요?',
    '지금 나에게 가장 필요한 내면의 휴식과 위로의 메시지는 무엇인가요?',
    '갈등이 있었던 사람과 다시 편안한 대화의 물꼬를 틀 수 있을까요?',
  ],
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

export const TarotReading: React.FC<Props> = ({ onSaveArchive }) => {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [question, setQuestion] = useState('');
  const [deck, setDeck] = useState<TarotCardData[]>(() => [...MAJOR_ARCANA].sort(() => Math.random() - 0.5));
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [drawnCards, setDrawnCards] = useState<DrawnCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [readingResult, setReadingResult] = useState<any>(null);
  const [saved, setSaved] = useState(false);

  const handleSelectCard = (index: number) => {
    if (drawnCards.length > 0) return;
    if (selectedIndices.includes(index)) {
      setSelectedIndices(selectedIndices.filter((i) => i !== index));
      return;
    }
    if (selectedIndices.length >= 3) return;

    const next = [...selectedIndices, index];
    setSelectedIndices(next);

    if (next.length === 3) {
      const picked: DrawnCard[] = next.map((deckIdx, posIdx) => ({
        ...deck[deckIdx],
        position: SPREAD_POSITIONS[posIdx],
        isReversed: Math.random() < 0.3,
        flipped: false,
      }));
      setDrawnCards(picked);
    }
  };

  const handleFlipCard = (idx: number) => {
    setDrawnCards((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, flipped: true } : c))
    );
  };

  const handleFlipAll = () => {
    setDrawnCards((prev) => prev.map((c) => ({ ...c, flipped: true })));
  };

  const allFlipped = drawnCards.length === 3 && drawnCards.every((c) => c.flipped);

  const handleRequestAIReading = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tarot/reading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          question: question.trim() || `${category}에 대한 현재 흐름과 조언`,
          cards: drawnCards.map((c) => ({
            position: c.position,
            name: `${c.koreanName} (${c.name})`,
            isReversed: c.isReversed,
            keywords: c.isReversed ? c.reversedKeywords : c.uprightKeywords,
          })),
        }),
      });
      const data = await res.json();
      setReadingResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setDeck([...MAJOR_ARCANA].sort(() => Math.random() - 0.5));
    setSelectedIndices([]);
    setDrawnCards([]);
    setReadingResult(null);
    setSaved(false);
  };

  const handleSave = () => {
    if (!readingResult) return;
    onSaveArchive({
      id: `tarot-${Date.now()}`,
      type: 'tarot',
      title: `타로 리딩 · ${category}`,
      subtitle: drawnCards.map((c) => c.koreanName).join(' · '),
      createdAt: new Date().toLocaleString('ko-KR'),
      summary: readingResult.summary,
      details: readingResult,
    });
    setSaved(true);
  };

  const findMatchedDrawnCard = (item: any, idx: number): DrawnCard | undefined => {
    if (drawnCards[idx]) {
      const byName = drawnCards.find(
        (c) =>
          item?.cardName &&
          (String(item.cardName).includes(c.koreanName) || String(item.cardName).includes(c.name))
      );
      return byName || drawnCards[idx];
    }
    return undefined;
  };

  const suggestedList = RECOMMENDED_QUESTIONS[category] || [];
  const summaryBlocks = splitIntoShortBlocks(readingResult?.summary);
  const summaryOneLine = extractOneLineSummary(readingResult?.summary);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gold-400/15 pb-6">
          <div>
            <p className="font-display text-xs tracking-[0.28em] text-gold-300 uppercase mb-1.5">
              ARCANA TAROT SALON
            </p>
            <h2 className="text-2xl md:text-3xl font-serif font-semibold text-[#FBF7EE]">
              AI 질문형 타로 리딩
            </h2>
          </div>
          {(drawnCards.length > 0 || selectedIndices.length > 0) && (
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-gold-200 hover:text-gold-100 border border-gold-400/30 hover:border-gold-400/60 bg-obsidian-950/70 px-3.5 py-2 rounded-xl transition self-start"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              덱 다시 섞기
            </button>
          )}
        </div>

        {/* Step 1: 고민 분야, 추천 질문 주제, 직접 입력 */}
        <div className="mt-6 space-y-5">
          <div>
            <span className="block text-xs text-slate-400 mb-2">01. 상담 분야 선택</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs tracking-wide transition ${
                    category === cat
                      ? 'bg-gradient-to-r from-[#E5C675] to-[#B88E32] text-obsidian-950 font-semibold shadow-[0_4px_16px_rgba(207,168,73,0.3)]'
                      : 'bg-obsidian-950/80 text-slate-300 border border-gold-400/20 hover:border-gold-400/50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* 추천 질문 주제 영역 */}
          <div className="bg-obsidian-950/65 border border-gold-400/20 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gold-300 font-medium flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                추천 질문 주제 (클릭하면 질문창에 바로 채워집니다)
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:inline">{category}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {suggestedList.map((item, idx) => {
                const isCurrent = question === item;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setQuestion(item)}
                    className={`text-left px-3.5 py-2.5 rounded-lg text-xs leading-relaxed border transition flex items-start gap-2 ${
                      isCurrent
                        ? 'bg-gold-400/15 border-gold-400/60 text-gold-100'
                        : 'bg-obsidian-900/70 border-slate-800/90 text-slate-300 hover:border-gold-400/40 hover:text-gold-100'
                    }`}
                  >
                    <span className="text-gold-400 shrink-0 mt-0.5">✦</span>
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 직접 질문 입력창 */}
          <div>
            <label className="block text-xs text-slate-400 mb-2">
              02. 마음속 질문 (추천 주제를 수정하거나 직접 자유롭게 적어보세요)
            </label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="마음속에 품은 질문을 한 문장으로 적어보세요..."
              className="w-full bg-obsidian-950/90 border border-gold-400/30 rounded-xl px-4 py-3.5 text-sm text-[#F5F0E6] placeholder-slate-500 focus:outline-none focus:border-gold-300 transition"
            />
          </div>
        </div>

        {/* Step 2: 타로 덱 펼치기 */}
        {drawnCards.length === 0 ? (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gold-200">
                03. 직감이 이끄는 카드 <span className="font-bold text-gold-300">3장</span>을 차례로 선택해 주세요 ({selectedIndices.length}/3)
              </p>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-11 gap-2.5 py-5 px-3 bg-obsidian-950/70 rounded-2xl border border-gold-400/15">
              {deck.slice(0, 22).map((card, idx) => {
                const isSelected = selectedIndices.includes(idx);
                return (
                  <button
                    key={card.id}
                    onClick={() => handleSelectCard(idx)}
                    className={`aspect-[2/3] rounded-lg border transition-all duration-300 flex flex-col items-center justify-center relative group ${
                      isSelected
                        ? '-translate-y-3 border-gold-300 bg-gold-400/20 shadow-[0_0_24px_rgba(229,198,117,0.4)]'
                        : 'border-gold-400/25 bg-gradient-to-b from-[#161D38] to-[#0A0E1C] hover:-translate-y-1.5 hover:border-gold-300/70'
                    }`}
                  >
                    <div className="w-4/5 h-4/5 border border-gold-400/20 rounded flex items-center justify-center">
                      <span className="text-gold-400/70 group-hover:text-gold-200 text-xs">✦</span>
                    </div>
                    {isSelected && (
                      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-gold-300 text-obsidian-950 text-[11px] font-bold flex items-center justify-center shadow">
                        {selectedIndices.indexOf(idx) + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Step 3: 선택된 3장 카드 뒤집기 */
          <div className="mt-8 space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gold-200">각 카드를 터치하여 아르카나의 상징을 확인하세요</p>
              {!allFlipped && (
                <button
                  onClick={handleFlipAll}
                  className="text-xs text-gold-300 hover:text-gold-200 flex items-center gap-1.5 border border-gold-400/30 px-3 py-1.5 rounded-lg bg-obsidian-950/60"
                >
                  <Eye className="w-3.5 h-3.5" /> 한 번에 모두 공개
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {drawnCards.map((card, idx) => (
                <div
                  key={card.id}
                  onClick={() => handleFlipCard(idx)}
                  className="cursor-pointer perspective-1000"
                >
                  <div className="text-center text-xs text-gold-300/90 mb-2.5 font-medium tracking-widest">
                    {card.position}
                  </div>
                  <div
                    className={`relative h-72 rounded-2xl border transition-all duration-500 p-6 flex flex-col justify-between ${
                      card.flipped
                        ? 'bg-gradient-to-b from-[#1A2344] to-[#0B0F20] border-gold-300/65 shadow-[0_14px_36px_rgba(207,168,73,0.18)]'
                        : 'bg-gradient-to-br from-[#131933] to-[#080B17] border-gold-400/30 hover:border-gold-300'
                    }`}
                  >
                    {!card.flipped ? (
                      <div className="h-full border border-gold-400/20 rounded-xl flex flex-col items-center justify-center gap-2.5">
                        <span className="text-2xl text-gold-300 animate-pulse">☽ ✦ ☾</span>
                        <span className="text-xs text-slate-400 tracking-wider">터치하여 카드 공개</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs text-gold-300">
                          <span className="font-display tracking-widest">ARCANA {card.numeral}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] ${card.isReversed ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30' : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'}`}>
                            {card.isReversed ? '역방향' : '정방향'}
                          </span>
                        </div>
                        <div className={`my-auto text-center transition-transform ${card.isReversed ? 'rotate-180' : ''}`}>
                          <div className="w-16 h-16 mx-auto rounded-full border border-gold-400/35 bg-gold-400/10 flex items-center justify-center text-3xl text-gold-200">
                            {card.symbol}
                          </div>
                        </div>
                        <div className="text-center">
                          <h4 className="font-serif text-lg font-semibold text-[#FBF7EE]">{card.koreanName}</h4>
                          <p className="font-display text-[11px] text-gold-300/80 uppercase tracking-[0.2em]">{card.name}</p>
                          <p className="text-xs text-slate-300 mt-2.5 line-clamp-2">
                            {card.isReversed ? card.reversedKeywords : card.uprightKeywords}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {allFlipped && !readingResult && (
              <div className="flex justify-center pt-3">
                <button
                  onClick={handleRequestAIReading}
                  disabled={loading}
                  className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#E5C675] to-[#B88E32] text-obsidian-950 font-semibold text-sm shadow-[0_8px_28px_rgba(207,168,73,0.3)] hover:brightness-110 transition flex items-center gap-2 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {loading ? '아르카나의 상징을 엮어내는 중...' : 'AI 타로 심층 리딩 받기'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Step 4: AI 타로 해석 결과 */}
      {readingResult && (
        <div className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 space-y-6 border-gold-300/45">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold-400/15 pb-5">
            <div>
              <span className="font-display text-xs text-gold-300 tracking-[0.25em] uppercase">AI TAROT INTERPRETATION</span>
              <h3 className="text-2xl font-serif text-[#FBF7EE] mt-1">카드가 전하는 이야기</h3>
            </div>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-400/15 hover:bg-gold-400/25 border border-gold-400/40 text-gold-200 text-xs font-medium transition self-start"
            >
              <BookmarkCheck className="w-4 h-4" />
              {saved ? '서재에 저장 완료' : '리딩 결과 저장'}
            </button>
          </div>

          <div className="bg-obsidian-950/75 border border-gold-400/25 rounded-xl p-5 space-y-4">
            <div className="space-y-2">
              {summaryBlocks.map((block, idx) => (
                <p key={idx} className="text-gold-200 font-serif text-base leading-7">
                  {block}
                </p>
              ))}
            </div>

            {summaryOneLine && (
              <div className="pt-2.5 border-t border-gold-400/15 text-xs sm:text-sm text-amber-100/95">
                <span className="font-semibold text-gold-300 mr-1.5">핵심 요약:</span>
                <span>{summaryOneLine}</span>
              </div>
            )}

            {/* 3장 스프레드 조합 흐름 스트립 */}
            {drawnCards.length === 3 && (
              <div className="pt-3 border-t border-gold-400/15 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-gold-300/90">
                  <Layers className="w-3.5 h-3.5" />
                  <span>3장 스프레드 조합 흐름</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {drawnCards.map((c, i) => (
                    <div
                      key={c.id}
                      className="rounded-lg bg-obsidian-900/80 border border-slate-800/90 px-3 py-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] text-gold-300 font-medium">{c.position}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            c.isReversed
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {c.isReversed ? '역방향' : '정방향'}
                        </span>
                      </div>
                      <div className="font-medium text-[#FBF7EE]">
                        {i + 1}. {c.koreanName}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">
                        {c.isReversed ? c.reversedKeywords : c.uprightKeywords}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {readingResult.cardReadings?.map((item: any, i: number) => {
              const matched = findMatchedDrawnCard(item, i);
              const positionLabel = item?.position || matched?.position || SPREAD_POSITIONS[i];
              const isReversed =
                typeof item?.isReversed === 'boolean' ? item.isReversed : Boolean(matched?.isReversed);
              const keywords =
                item?.keywords ||
                (matched ? (matched.isReversed ? matched.reversedKeywords : matched.uprightKeywords) : '');
              const blocks = splitIntoShortBlocks(item?.interpretation);
              const cardOneLine = extractOneLineSummary(item?.interpretation);

              return (
                <div
                  key={i}
                  className="bg-obsidian-950/60 border border-gold-400/15 rounded-xl p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs text-gold-300 font-semibold">{positionLabel}</div>
                    <div className="text-base font-serif text-[#FBF7EE]">{item.cardName}</div>

                    {/* 위치 + 정/역방향 + 키워드 조립 칩 */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] py-1">
                      <span className="px-2 py-0.5 rounded bg-obsidian-900 text-gold-300 border border-gold-400/20">
                        {positionLabel}
                      </span>
                      <span className="text-slate-600">+</span>
                      <span
                        className={`px-2 py-0.5 rounded border ${
                          isReversed
                            ? 'bg-rose-500/10 text-rose-200 border-rose-400/25'
                            : 'bg-emerald-500/10 text-emerald-200 border-emerald-400/25'
                        }`}
                      >
                        {isReversed ? '역방향' : '정방향'}
                      </span>
                      {keywords && (
                        <>
                          <span className="text-slate-600">+</span>
                          <span className="px-2 py-0.5 rounded bg-gold-400/10 text-gold-200/90 border border-gold-400/15">
                            {keywords}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="space-y-2 pt-1.5 border-t border-slate-800/70">
                      {blocks.map((block, bIdx) => (
                        <p key={bIdx} className="text-sm text-slate-300 leading-7">
                          {block}
                        </p>
                      ))}
                    </div>
                  </div>

                  {cardOneLine && (
                    <div className="pt-2.5 border-t border-gold-400/15 text-xs text-gold-100/90 leading-relaxed">
                      <span className="font-semibold text-gold-300 mr-1">한 줄 요약:</span>
                      <span>{cardOneLine}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-gold-400/10 border border-gold-400/30 rounded-xl p-4 text-sm text-gold-100 leading-7">
            <span className="font-semibold text-gold-300 mr-2">✦ 아틀리에의 한 줄 조언:</span>
            <span>{extractOneLineSummary(readingResult.advice) || readingResult.advice}</span>
          </div>
        </div>
      )}
    </div>
  );
};
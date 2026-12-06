import React, { useState } from 'react';
import { Sparkles, HeartHandshake, BookmarkCheck } from 'lucide-react';
import { ArchiveItem } from '../types';

interface Props {
  onSaveArchive: (item: ArchiveItem) => void;
}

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

export const AffinityStars: React.FC<Props> = ({ onSaveArchive }) => {
  const [personA, setPersonA] = useState({ name: '나', birth: '2003-05-15' });
  const [personB, setPersonB] = useState({ name: '상대방', birth: '2003-09-21' });
  const [relation, setRelation] = useState('연인 · 썸');
  const [result, setResult] = useState<any>(null);
  const [saved, setSaved] = useState(false);

  const calculateAffinity = (e: React.FormEvent) => {
    e.preventDefault();
    const sumA = personA.birth.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    const sumB = personB.birth.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    const score = 76 + ((sumA + sumB + relation.length * 7) % 21);

    const nameA = personA.name.trim() || '첫 번째 별';
    const nameB = personB.name.trim() || '두 번째 별';

    setResult({
      score,
      chemistry:
        score >= 90
          ? '서로의 빈틈을 자연스럽게 채워주는 천생의 별자리 궤도'
          : score >= 83
          ? '대화가 깊어질수록 신뢰가 단단해지는 조화로운 인연'
          : '서로 다른 시선이 새로운 영감을 불어넣어 주는 보완적 관계',
      strength: `${nameA}님의 신중한 중심과 ${nameB}님의 유연한 감각이 만나 함께할 때 시너지가 커집니다. 중요한 결정을 내릴 때 서로의 속도를 존중해 주면 오래도록 편안한 관계를 이어갈 수 있습니다. 작은 온도 차이를 서두르지 않고 맞춰 가는 과정이 두 사람의 거리를 더 가깝게 만듭니다.`,
      tip: '가끔은 결론을 내리기보다 상대의 이야기를 끝까지 들어주는 시간을 가져보세요.',
    });
    setSaved(false);
  };

  const handleSave = () => {
    if (!result) return;
    onSaveArchive({
      id: `affinity-${Date.now()}`,
      type: 'affinity',
      title: `인연의 별 · ${personA.name} ♥ ${personB.name}`,
      subtitle: `${relation} · 조화 지수 ${result.score}점`,
      createdAt: new Date().toLocaleString('ko-KR'),
      summary: result.chemistry,
    });
    setSaved(true);
  };

  const strengthBlocks = splitIntoShortBlocks(result?.strength);
  const strengthOneLine = extractOneLineSummary(result?.strength);

  return (
    <div className="space-y-6 animate-fade-up">
      <form onSubmit={calculateAffinity} className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 space-y-6">
        <div className="border-b border-gold-400/15 pb-5">
          <p className="font-display text-xs tracking-[0.28em] text-gold-300 uppercase mb-1.5">CELESTIAL COMPATIBILITY</p>
          <h2 className="text-2xl md:text-3xl font-serif font-semibold text-[#FBF7EE]">인연의 별 · 두 사람의 궁합</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {['연인 · 썸', '친구 · 동료', '가족 · 선후배'].map((r) => (
            <button
              type="button"
              key={r}
              onClick={() => setRelation(r)}
              className={`px-4 py-1.5 rounded-full text-xs transition ${
                relation === r
                  ? 'bg-gradient-to-r from-[#E5C675] to-[#B88E32] text-obsidian-950 font-semibold'
                  : 'bg-obsidian-950/75 text-slate-300 border border-gold-400/20'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-obsidian-950/75 border border-gold-400/20 rounded-xl p-4 space-y-3">
            <div className="text-xs text-gold-300 font-medium">첫 번째 별</div>
            <input
              type="text"
              value={personA.name}
              onChange={(e) => setPersonA({ ...personA, name: e.target.value })}
              placeholder="이름"
              className="w-full bg-obsidian-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-[#F5F0E6]"
            />
            <input
              type="date"
              value={personA.birth}
              onChange={(e) => setPersonA({ ...personA, birth: e.target.value })}
              className="w-full bg-obsidian-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-gold-200"
            />
          </div>

          <div className="bg-obsidian-950/75 border border-gold-400/20 rounded-xl p-4 space-y-3">
            <div className="text-xs text-gold-300 font-medium">두 번째 별</div>
            <input
              type="text"
              value={personB.name}
              onChange={(e) => setPersonB({ ...personB, name: e.target.value })}
              placeholder="상대방 이름"
              className="w-full bg-obsidian-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-[#F5F0E6]"
            />
            <input
              type="date"
              value={personB.birth}
              onChange={(e) => setPersonB({ ...personB, birth: e.target.value })}
              className="w-full bg-obsidian-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-gold-200"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#E5C675] to-[#B88E32] text-obsidian-950 font-semibold text-sm hover:brightness-110 transition flex items-center justify-center gap-2"
        >
          <HeartHandshake className="w-4 h-4" />
          두 별의 인연 흐름 살펴보기
        </button>
      </form>

      {result && (
        <div className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 space-y-5 border-gold-300/45">
          <div className="flex items-center justify-between border-b border-gold-400/15 pb-4">
            <div>
              <span className="text-xs text-gold-300">{relation} 조화 분석</span>
              <h3 className="text-2xl font-serif text-[#FBF7EE] mt-1">
                인연 조화 지수 <span className="text-gold-300 font-bold">{result.score}점</span>
              </h3>
            </div>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-400/15 border border-gold-400/40 text-gold-200 text-xs"
            >
              <BookmarkCheck className="w-4 h-4" />
              {saved ? '저장 완료' : '궁합 기록 저장'}
            </button>
          </div>

          <p className="text-lg font-serif text-gold-200">&ldquo;{result.chemistry}&rdquo;</p>

          <div className="bg-obsidian-950/65 border border-gold-400/15 rounded-xl p-4 space-y-3">
            <div className="space-y-2">
              {strengthBlocks.map((block, idx) => (
                <p key={idx} className="text-sm text-slate-300 leading-7">
                  {block}
                </p>
              ))}
            </div>

            {strengthOneLine && (
              <div className="pt-2.5 border-t border-slate-800/80 text-xs sm:text-sm text-gold-100/95">
                <span className="font-semibold text-gold-300 mr-1.5">한 줄 요약:</span>
                <span>{strengthOneLine}</span>
              </div>
            )}
          </div>

          <div className="bg-gold-400/10 border border-gold-400/25 rounded-xl p-4 text-xs md:text-sm text-gold-100 leading-7">
            <Sparkles className="w-4 h-4 inline mr-1.5 text-gold-300" />
            <span className="font-semibold text-gold-300 mr-1">관계 팁:</span>
            <span>{result.tip}</span>
          </div>
        </div>
      )}
    </div>
  );
};
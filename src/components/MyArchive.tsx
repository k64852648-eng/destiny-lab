import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Trash2,
  Sparkles,
  Eye,
  X,
  PenLine,
  Check,
  Filter,
  CalendarDays,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ArchiveItem, ServiceTabId } from '../types';

interface Props {
  items: ArchiveItem[];
  onDelete: (id: string) => void;
}

interface ParsedDateInfo {
  key: string; // YYYY-MM-DD
  label: string; // YYYY년 M월 D일
  year: number;
  month: number; // 1-12
  day: number;
}

const TYPE_BADGE: Partial<Record<ServiceTabId, string>> = {
  tarot: '타로 리딩',
  saju: '사주 명식',
  today: '오늘의 별',
  affinity: '인연의 별',
};

const FILTER_TABS: Array<{ id: 'all' | ServiceTabId; label: string }> = [
  { id: 'all', label: '전체 기록' },
  { id: 'saju', label: '사주 명식' },
  { id: 'tarot', label: '타로 리딩' },
  { id: 'today', label: '오늘의 별' },
  { id: 'affinity', label: '인연의 별' },
];

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const DAY_NOTES_STORAGE_KEY = 'destiny-lab-v4-archive-day-notes';
const LEGACY_NOTES_STORAGE_KEY = 'destiny-lab-v4-archive-notes';

const toDateKey = (year: number, month: number, day: number): string => {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
};

const parseCreatedAtDate = (createdAt?: string): ParsedDateInfo => {
  if (createdAt) {
    const dotMatch = createdAt.match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
    if (dotMatch) {
      const year = Number(dotMatch[1]);
      const month = Number(dotMatch[2]);
      const day = Number(dotMatch[3]);
      return {
        key: toDateKey(year, month, day),
        label: `${year}년 ${month}월 ${day}일`,
        year,
        month,
        day,
      };
    }

    const isoMatch = createdAt.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      return {
        key: toDateKey(year, month, day),
        label: `${year}년 ${month}월 ${day}일`,
        year,
        month,
        day,
      };
    }
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  return {
    key: toDateKey(year, month, day),
    label: `${year}년 ${month}월 ${day}일`,
    year,
    month,
    day,
  };
};

const cleanSingleSentence = (raw?: string): string => {
  if (!raw) return '';
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  const match = cleaned.match(/^.*?[.!?](?:\s|$)/);
  return match ? match[0].trim() : cleaned;
};

const getCardShortSummary = (item: ArchiveItem): string => {
  const details = item.details as Record<string, any> | undefined;
  const rawSource =
    (typeof details?.oneLineSummary === 'string' && details.oneLineSummary.trim()) ||
    (typeof details?.advice === 'string' && details.advice.trim()) ||
    item.summary ||
    '';

  const candidate = cleanSingleSentence(rawSource);
  if (!candidate) return '상세 보기에서 오늘의 기록을 확인해 보세요.';
  if (candidate.length <= 76) return candidate;
  return `${candidate.slice(0, 74).trim()}…`;
};

const buildDayRecordPulse = (entries: ArchiveItem[]): string => {
  if (entries.length === 0) return '';

  const presentTypes = new Set<ServiceTabId>(entries.map((e) => e.type));
  const hasSaju = presentTypes.has('saju');
  const hasTarot = presentTypes.has('tarot');
  const hasToday = presentTypes.has('today');
  const hasAffinity = presentTypes.has('affinity');

  if (hasSaju && hasTarot && hasToday && hasAffinity) {
    return '큰 축(사주)과 지금의 질문(타로), 하루의 공기(오늘의 별)와 관계의 결(인연의 별)이 고르게 모인 날이에요.';
  }

  if (entries.length >= 3) {
    const names = Array.from(presentTypes)
      .map((t) => TYPE_BADGE[t])
      .filter(Boolean)
      .join('·');
    return `${names} 기록이 이어지며 오늘 하루의 마음과 흐름을 다각도로 비춰 본 날이에요.`;
  }

  if (entries.length === 2) {
    const [first, second] = entries;
    return `${TYPE_BADGE[first.type] ?? '기록'}과 ${
      TYPE_BADGE[second.type] ?? '기록'
    }이 만나 오늘의 마음을 차분히 짚어 본 날이에요.`;
  }

  const single = entries[0];
  const shortLine = getCardShortSummary(single);
  return `${TYPE_BADGE[single.type] ?? '오늘의 기록'}을 남기며 “${shortLine}”이라는 결을 마음에 새긴 날이에요.`;
};

export const MyArchive: React.FC<Props> = ({ items, onDelete }) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | ServiceTabId>('all');
  const [viewMode, setViewMode] = useState<'diary' | 'grid'>('diary');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1); // 1-12

  const [selectedItem, setSelectedItem] = useState<ArchiveItem | null>(null);
  const [dayNotesMap, setDayNotesMap] = useState<Record<string, string>>({});
  const [dayDrafts, setDayDrafts] = useState<Record<string, string>>({});
  const [savedNoticeKey, setSavedNoticeKey] = useState<string | null>(null);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    try {
      const rawDayNotes = localStorage.getItem(DAY_NOTES_STORAGE_KEY);
      if (rawDayNotes) {
        const parsed = JSON.parse(rawDayNotes);
        setDayNotesMap(parsed);
        setDayDrafts(parsed);
        return;
      }

      const rawLegacy = localStorage.getItem(LEGACY_NOTES_STORAGE_KEY);
      if (rawLegacy && items.length > 0) {
        const legacyMap: Record<string, string> = JSON.parse(rawLegacy);
        const migrated: Record<string, string> = {};
        items.forEach((item) => {
          const note = legacyMap[item.id]?.trim();
          if (note) {
            const dateKey = parseCreatedAtDate(item.createdAt).key;
            migrated[dateKey] = migrated[dateKey]
              ? `${migrated[dateKey]} / ${note}`
              : note;
          }
        });
        if (Object.keys(migrated).length > 0) {
          setDayNotesMap(migrated);
          setDayDrafts(migrated);
          localStorage.setItem(DAY_NOTES_STORAGE_KEY, JSON.stringify(migrated));
        }
      }
    } catch (err) {
      console.error('Failed to load archive day notes:', err);
    }
  }, [items]);

  const persistDayNotes = (nextMap: Record<string, string>) => {
    setDayNotesMap(nextMap);
    try {
      localStorage.setItem(DAY_NOTES_STORAGE_KEY, JSON.stringify(nextMap));
    } catch (err) {
      console.error('Failed to save archive day notes:', err);
    }
  };

  const recordedDateKeys = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      set.add(parseCreatedAtDate(item.createdAt).key);
    });
    return set;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedFilter === 'all') return items;
    return items.filter((item) => item.type === selectedFilter);
  }, [items, selectedFilter]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{
      dateKey: string;
      dateLabel: string;
      entries: ArchiveItem[];
    }> = [];
    const indexByKey = new Map<string, number>();

    filteredItems.forEach((item) => {
      const info = parseCreatedAtDate(item.createdAt);
      const existingIdx = indexByKey.get(info.key);
      if (existingIdx !== undefined) {
        groups[existingIdx].entries.push(item);
      } else {
        indexByKey.set(info.key, groups.length);
        groups.push({
          dateKey: info.key,
          dateLabel: info.label,
          entries: [item],
        });
      }
    });

    return groups;
  }, [filteredItems]);

  const visibleGroups = useMemo(() => {
    if (!selectedDateKey) return groupedByDate;
    return groupedByDate.filter((g) => g.dateKey === selectedDateKey);
  }, [groupedByDate, selectedDateKey]);

  const showSavedFeedback = (key: string) => {
    setSavedNoticeKey(key);
    setTimeout(() => {
      setSavedNoticeKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleSaveDayNote = (dateKey: string) => {
    const trimmed = (dayDrafts[dateKey] ?? '').trim();
    const nextMap = { ...dayNotesMap };
    if (trimmed) {
      nextMap[dateKey] = trimmed;
    } else {
      delete nextMap[dateKey];
    }
    persistDayNotes(nextMap);
    showSavedFeedback(dateKey);
  };

  const handleSelectCalendarDate = (year: number, month: number, day: number) => {
    const key = toDateKey(year, month, day);
    setViewMode('diary');
    setSelectedDateKey(key);
    setCalendarOpen(false);

    requestAnimationFrame(() => {
      const target = sectionRefs.current[key];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handlePrevMonth = () => {
    if (calMonth === 1) {
      setCalYear((y) => y - 1);
      setCalMonth(12);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 12) {
      setCalYear((y) => y + 1);
      setCalMonth(1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(calYear, calMonth - 1, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();
    const cells: Array<{ day: number | null; key: string | null }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, key: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, key: toDateKey(calYear, calMonth, d) });
    }
    return cells;
  }, [calYear, calMonth]);

  const renderDetailsBody = (item: ArchiveItem) => {
    const details = item.details as Record<string, any> | undefined;

    if (!details) {
      return (
        <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
          {item.summary}
        </p>
      );
    }

    if (item.type === 'saju' && details.interpretation) {
      const interp = details.interpretation as Record<string, string>;
      const sections = [
        { label: '타고난 성향', value: interp.innatePersonality },
        { label: '강점과 보완할 점', value: interp.strengthsAndImprovements },
        { label: '인간관계 성향', value: interp.relationships },
        { label: '직업 및 진로 성향', value: interp.careerAndPath },
        { label: '연애 성향', value: interp.loveStyle },
        { label: '2026년 운세', value: interp.yearlyFortune2026 },
      ].filter((sec) => Boolean(sec.value));

      return (
        <div className="space-y-4">
          {details.chart?.elements && (
            <div className="bg-obsidian-900/80 border border-gold-400/20 rounded-xl p-3.5">
              <div className="text-xs text-gold-300 font-medium mb-2">저장 당시 오행 분포</div>
              <div className="flex flex-wrap gap-2">
                {(['목', '화', '토', '금', '수'] as const).map((el) => (
                  <span
                    key={el}
                    className="text-xs px-2.5 py-1 rounded-lg bg-obsidian-950 border border-slate-800 text-slate-200"
                  >
                    {el}: <strong>{details.chart.elements[el] ?? 0}</strong>개
                  </span>
                ))}
              </div>
            </div>
          )}

          {sections.map((sec) => (
            <div
              key={sec.label}
              className="bg-obsidian-900/60 border border-slate-800/90 rounded-xl p-4 space-y-1.5"
            >
              <div className="text-xs font-semibold text-gold-300">{sec.label}</div>
              <p className="text-xs md:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {sec.value}
              </p>
            </div>
          ))}
        </div>
      );
    }

    if (item.type === 'tarot' && (details.summary || Array.isArray(details.cardReadings))) {
      return (
        <div className="space-y-4">
          {details.summary && (
            <div className="bg-obsidian-900/75 border border-gold-400/20 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-semibold text-gold-300">종합 리딩</div>
              <p className="text-xs md:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {details.summary}
              </p>
            </div>
          )}

          {Array.isArray(details.cardReadings) && details.cardReadings.length > 0 && (
            <div className="space-y-2.5">
              {details.cardReadings.map((card: any, idx: number) => (
                <div
                  key={`${card.cardName || 'card'}-${idx}`}
                  className="bg-obsidian-900/60 border border-slate-800/90 rounded-xl p-4 space-y-1"
                >
                  <div className="text-xs font-semibold text-gold-200">
                    {card.position ? `${card.position} · ` : ''}
                    {card.cardName || `카드 ${idx + 1}`}
                  </div>
                  <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
                    {card.interpretation}
                  </p>
                </div>
              ))}
            </div>
          )}

          {details.advice && (
            <div className="bg-gold-400/10 border border-gold-400/25 rounded-xl p-4 space-y-1">
              <div className="text-xs font-semibold text-gold-300">오늘의 조언</div>
              <p className="text-xs md:text-sm text-slate-100 leading-relaxed">{details.advice}</p>
            </div>
          )}
        </div>
      );
    }

    return (
      <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
        {item.summary}
      </p>
    );
  };

  const renderArchiveCard = (item: ArchiveItem) => {
    const shortSummary = getCardShortSummary(item);

    return (
      <div
        key={item.id}
        className="bg-obsidian-950/80 border border-gold-400/20 hover:border-gold-400/40 rounded-xl p-5 space-y-3 flex flex-col justify-between transition"
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-gold-400/15 text-gold-300 border border-gold-400/30">
              {TYPE_BADGE[item.type]}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedItem(item)}
                className="inline-flex items-center gap-1 text-[11px] text-gold-200/90 hover:text-gold-200 px-2 py-1 rounded-lg bg-gold-400/10 border border-gold-400/20 transition"
                title="상세 보기"
              >
                <Eye className="w-3 h-3" />
                <span>상세 보기</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="text-slate-500 hover:text-rose-300 transition p-1"
                title="기록 삭제"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <h3
            onClick={() => setSelectedItem(item)}
            className="text-base font-serif font-semibold text-[#FBF7EE] cursor-pointer hover:text-gold-200 transition"
          >
            {item.title}
          </h3>
          {item.subtitle && (
            <p className="text-xs text-gold-300/80">{item.subtitle}</p>
          )}
          <div className="pt-1.5">
            <span className="text-[10px] font-semibold tracking-wider text-gold-300/80 block mb-0.5">
              핵심 요약
            </span>
            <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
              {shortSummary}
            </p>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
          <span>{item.createdAt}</span>
          <Sparkles className="w-3 h-3 text-gold-400/50" />
        </div>
      </div>
    );
  };

  return (
    <div className="luxury-panel ornate-frame rounded-2xl p-6 md:p-9 space-y-6 animate-fade-up">
      <div className="border-b border-gold-400/15 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-display text-xs tracking-[0.28em] text-gold-300 uppercase mb-1.5">
            MY CELESTIAL DIARY ARCHIVE
          </p>
          <h2 className="text-2xl md:text-3xl font-serif font-semibold text-[#FBF7EE]">나의 서재</h2>
          <p className="text-xs text-slate-400 mt-1">
            하루 동안 마주한 별과 카드의 흔적을 날짜별로 돌아보고, 그날 하루의 회고를 남겨보세요.
          </p>
        </div>
        <span className="text-xs text-slate-400 shrink-0">
          표시 중 {filteredItems.length} / 전체 {items.length}개
        </span>
      </div>

      {items.length > 0 && (
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <Filter className="w-3.5 h-3.5 text-gold-300/80 shrink-0 mr-1" />
            {FILTER_TABS.map((tab) => {
              const active = selectedFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition shrink-0 ${
                    active
                      ? 'bg-gold-400/20 border-gold-300 text-gold-200 font-medium'
                      : 'bg-obsidian-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="px-2.5 py-1.5 rounded-xl text-xs bg-gold-400/15 hover:bg-gold-400/25 text-gold-200 border border-gold-300/30 transition"
              >
                전체 날짜 보기
              </button>
            )}

            <div className="inline-flex items-center rounded-xl bg-obsidian-950/80 border border-slate-800 p-1">
              <button
                type="button"
                onClick={() => {
                  if (viewMode === 'diary') {
                    setCalendarOpen((prev) => !prev);
                  } else {
                    setViewMode('diary');
                    setCalendarOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs transition ${
                  viewMode === 'diary'
                    ? 'bg-gold-400/20 text-gold-200 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>날짜별 일기</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('grid');
                  setSelectedDateKey(null);
                  setCalendarOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs transition ${
                  viewMode === 'grid'
                    ? 'bg-gold-400/20 text-gold-200 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>모아 보기</span>
              </button>
            </div>
          </div>

          {calendarOpen && (
            <div className="sm:absolute sm:right-0 sm:top-12 z-30 w-full sm:w-72 rounded-2xl bg-obsidian-950/95 border border-gold-400/35 p-4 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1 rounded-lg text-slate-400 hover:text-gold-200 hover:bg-obsidian-900 transition"
                  title="이전 달"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-serif font-semibold text-gold-200">
                  {calYear}년 {calMonth}월
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1 rounded-lg text-slate-400 hover:text-gold-200 hover:bg-obsidian-900 transition"
                  title="다음 달"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-slate-500">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {calendarCells.map((cell, idx) => {
                  if (!cell.day || !cell.key) {
                    return <div key={`empty-${idx}`} className="h-8" />;
                  }

                  const hasRecord = recordedDateKeys.has(cell.key);
                  const isSelected = selectedDateKey === cell.key;

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => handleSelectCalendarDate(calYear, calMonth, cell.day!)}
                      className={`h-8 rounded-lg text-xs flex flex-col items-center justify-center relative transition ${
                        isSelected
                          ? 'bg-gold-400/30 text-gold-100 border border-gold-300 font-semibold'
                          : hasRecord
                          ? 'bg-gold-400/10 text-gold-200 hover:bg-gold-400/20 border border-gold-400/25'
                          : 'text-slate-500 hover:bg-obsidian-900 hover:text-slate-300'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {hasRecord && (
                        <span className="w-1 h-1 rounded-full bg-gold-300 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">금빛 점: 기록이 있는 날</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDateKey(null);
                    setCalendarOpen(false);
                  }}
                  className="text-gold-300 hover:text-gold-200"
                >
                  전체 보기
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {filteredItems.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-gold-400/40 mx-auto" />
          <p className="text-slate-300 font-serif">
            {items.length === 0
              ? '아직 서재에 보관된 하루의 기록이 없습니다.'
              : '선택한 분류에 해당하는 기록이 없습니다.'}
          </p>
          <p className="text-xs text-slate-500">
            오늘의 별, 타로 리딩, 사주 명식, 인연의 별에서 기록을 남기면 이곳에 날짜별로 쌓입니다.
          </p>
        </div>
      ) : viewMode === 'diary' ? (
        <div className="space-y-8">
          {visibleGroups.map((group) => {
            const dayPulse = buildDayRecordPulse(group.entries);
            const savedDayNote = dayNotesMap[group.dateKey] ?? '';
            const currentDayDraft = dayDrafts[group.dateKey] ?? savedDayNote;
            const isDirty = currentDayDraft.trim() !== savedDayNote;

            return (
              <section
                key={group.dateKey}
                ref={(el) => {
                  sectionRefs.current[group.dateKey] = el;
                }}
                className="space-y-4 scroll-mt-6"
              >
                <div className="flex items-center justify-between border-b border-gold-400/15 pb-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-gold-300" />
                    <h3 className="text-base font-serif font-semibold text-gold-200">
                      {group.dateLabel}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400">{group.entries.length}개의 기록</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {group.entries.map((item) => renderArchiveCard(item))}
                </div>

                <div className="bg-obsidian-950/75 border border-gold-400/20 rounded-xl p-4 space-y-3">
                  {dayPulse && (
                    <div className="rounded-lg bg-gold-400/[0.07] border border-gold-400/20 px-3.5 py-2.5 space-y-1">
                      <span className="text-[10px] font-semibold tracking-wider text-gold-300 block">
                        오늘의 기록 결
                      </span>
                      <p className="text-xs md:text-sm text-amber-100/95 leading-relaxed">
                        {dayPulse}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`day-note-${group.dateKey}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300"
                      >
                        <PenLine className="w-3.5 h-3.5" />
                        <span>{group.dateLabel} 하루 돌아보기 메모</span>
                      </label>
                      <div className="flex items-center gap-2">
                        {savedNoticeKey === group.dateKey && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                            <Check className="w-3 h-3" />
                            저장됨
                          </span>
                        )}
                        {(isDirty || currentDayDraft.trim().length > 0) && (
                          <button
                            type="button"
                            onClick={() => handleSaveDayNote(group.dateKey)}
                            className="text-xs px-3 py-1 rounded-lg bg-gold-400/20 hover:bg-gold-400/30 text-gold-200 border border-gold-300/35 transition"
                          >
                            하루 메모 저장
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      id={`day-note-${group.dateKey}`}
                      rows={2}
                      value={currentDayDraft}
                      onChange={(e) =>
                        setDayDrafts((prev) => ({ ...prev, [group.dateKey]: e.target.value }))
                      }
                      placeholder="오늘 기록들을 돌아보며 느낀 점이나 남기고 싶은 마음 한 줄을 적어보세요."
                      className="w-full bg-obsidian-900/90 border border-slate-800 focus:border-gold-400/50 rounded-lg px-3 py-2 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition"
                    />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => renderArchiveCard(item))}
        </div>
      )}

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="luxury-panel ornate-frame rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 md:p-7 space-y-5 border border-gold-400/35"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-gold-400/15 pb-4">
              <div className="space-y-1">
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-gold-400/15 text-gold-300 border border-gold-400/30 inline-block">
                  {TYPE_BADGE[selectedItem.type]}
                </span>
                <h3 className="text-xl font-serif font-semibold text-[#FBF7EE]">
                  {selectedItem.title}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedItem.subtitle} · {selectedItem.createdAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition"
                title="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderDetailsBody(selectedItem)}
          </div>
        </div>
      )}
    </div>
  );
};
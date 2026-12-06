import React, { useState, useEffect } from 'react';
import { Moon, Sparkles, Compass, HeartHandshake, BookOpen, LayoutGrid } from 'lucide-react';
import { ArchiveItem, ServiceTabId, ViewMode } from './types';
import { AtelierPortal } from './components/AtelierPortal';
import { TodayStars } from './components/TodayStars';
import { TarotReading } from './components/TarotReading';
import { SajuAnalysis } from './components/SajuAnalysis';
import { AffinityStars } from './components/AffinityStars';
import { MyArchive } from './components/MyArchive';

const NAV_ITEMS: { id: ServiceTabId; label: string; icon: React.ElementType }[] = [
  { id: 'tarot', label: '타로 리딩', icon: Sparkles },
  { id: 'saju', label: '사주 명식', icon: Compass },
  { id: 'today', label: '오늘의 별', icon: Moon },
  { id: 'affinity', label: '인연의 별', icon: HeartHandshake },
  { id: 'archive', label: '나의 서재', icon: BookOpen },
];

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('portal');
  const [archive, setArchive] = useState<ArchiveItem[]>(() => {
    try {
      const saved = localStorage.getItem('destiny_lab_archive_v4');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('destiny_lab_archive_v4', JSON.stringify(archive));
  }, [archive]);

  const handleSaveArchive = (item: ArchiveItem) => {
    setArchive((prev) => [item, ...prev]);
  };

  const handleDeleteArchive = (id: string) => {
    setArchive((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden flex flex-col">
      {/* 은은한 밤하늘 천체 궤도 & 별빛 장식 */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-64 left-1/2 -translate-x-1/2 w-[780px] h-[780px] rounded-full border border-gold-400/[0.07] animate-slow-spin" />
        <div className="absolute -top-44 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full border border-dashed border-gold-300/[0.08]" />
        <div className="absolute top-16 left-[12%] w-1 h-1 rounded-full bg-gold-200 animate-twinkle" />
        <div className="absolute top-32 right-[16%] w-1.5 h-1.5 rounded-full bg-gold-300 animate-twinkle" />
        <div className="absolute top-1/2 left-[6%] w-1 h-1 rounded-full bg-gold-100 animate-twinkle" />
        <div className="absolute bottom-28 right-[10%] w-1 h-1 rounded-full bg-gold-200 animate-twinkle" />
      </div>

      {/* 상단 바: 포털 모드에서는 미니멀 브랜드 바, 서비스 진입 시 메뉴 스위처 표시 */}
      <header className="relative z-10 border-b border-gold-400/15 bg-obsidian-950/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <button
            onClick={() => setViewMode('portal')}
            className="flex items-center gap-3 text-left group self-start"
          >
            <div className="w-10 h-10 rounded-full border border-gold-400/40 bg-gradient-to-br from-gold-400/20 to-transparent flex items-center justify-center shadow-[0_0_20px_rgba(207,168,73,0.2)] group-hover:border-gold-300 transition">
              <Moon className="w-4 h-4 text-gold-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg sm:text-xl font-serif font-bold tracking-wide champagne-gold-text">
                  운명상점
                </span>
                <span className="text-[10px] font-display tracking-[0.26em] text-gold-300/75 uppercase">
                  DESTINY LAB
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Private Celestial &amp; Myeongri Atelier</p>
            </div>
          </button>

          {viewMode === 'portal' ? (
            <div className="hidden sm:flex items-center gap-4 text-[11px] font-display tracking-[0.22em] text-gold-300/75 uppercase">
              <span>TAROT · SAJU · ASTROLOGY</span>
            </div>
          ) : (
            <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <button
                onClick={() => setViewMode('portal')}
                className="px-3 py-2 rounded-xl border border-gold-400/25 bg-obsidian-900/70 text-gold-200 hover:border-gold-300 text-xs flex items-center gap-1.5 shrink-0 transition"
                title="전체 메뉴 선택 화면으로 돌아가기"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>전체 공간</span>
              </button>

              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = viewMode === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setViewMode(item.id)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? 'bg-gold-400/18 border-gold-300/65 text-gold-100 shadow-[0_4px_16px_rgba(207,168,73,0.18)]'
                        : 'bg-obsidian-900/40 border-transparent hover:border-gold-400/25 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-gold-300' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      {/* 메인 콘텐츠 영역 */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7">
        {viewMode === 'portal' && (
          <AtelierPortal onSelectService={(tab) => setViewMode(tab)} archiveCount={archive.length} />
        )}
        {viewMode === 'tarot' && <TarotReading onSaveArchive={handleSaveArchive} />}
        {viewMode === 'saju' && <SajuAnalysis onSaveArchive={handleSaveArchive} />}
        {viewMode === 'today' && <TodayStars onSaveArchive={handleSaveArchive} />}
        {viewMode === 'affinity' && <AffinityStars onSaveArchive={handleSaveArchive} />}
        {viewMode === 'archive' && <MyArchive items={archive} onDelete={handleDeleteArchive} />}
      </main>

      <footer className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 border-t border-gold-400/10 text-center text-xs text-slate-500">
        운명상점 (DESTINY LAB) · Private Celestial Atelier · 오락 및 자기 성찰을 위한 서비스
      </footer>
    </div>
  );
}

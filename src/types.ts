export type ViewMode = 'portal' | 'tarot' | 'saju' | 'today' | 'affinity' | 'archive';
export type ServiceTabId = Exclude<ViewMode, 'portal'>;

export interface SajuPillar {
  label: string;
  ganji: string;
  hanja: string;
  stem: string;
  branch: string;
  stemHanja: string;
  branchHanja: string;
  stemElement: string;
  branchElement: string;
  stemTenGod: string;
  branchTenGod: string;
}

export interface SajuChartResult {
  engineUsed: string;
  solarDate: string;
  trueSolarTime: string;
  unknownTime: boolean;
  dayMaster: string;
  gongmang: string;
  totalChars: number;
  pillars: {
    hour: SajuPillar | null;
    day: SajuPillar;
    month: SajuPillar;
    year: SajuPillar;
  };
  elements: Record<string, number>;
}

export interface SajuAIInterpretation {
  innatePersonality: string;
  strengthsAndImprovements: string;
  relationships: string;
  careerAndPath: string;
  loveStyle: string;
  yearlyFortune2026: string;
}

export interface ArchiveItem {
  id: string;
  type: ServiceTabId;
  title: string;
  subtitle: string;
  createdAt: string;
  summary: string;
  details?: any;
}

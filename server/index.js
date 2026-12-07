import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createRequire } from 'module';

dotenv.config();
const require = createRequire(import.meta.url);

let manseryeok = null;
try {
  manseryeok = require('manseryeok');
} catch (err) {
  console.warn('[Warning] manseryeok 패키지를 불러오지 못해 내장 절기·간지 계산 엔진을 사용합니다:', err.message);
}

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || process.env.API_PORT || 3001;

const CHEONGAN_INFO = {
  '갑': { hanja: '甲', element: '목', polarity: '양', image: '곧게 뻗어 나가는 큰 나무' },
  '을': { hanja: '乙', element: '목', polarity: '음', image: '바람에도 유연하게 흔들리는 화초와 덩굴' },
  '병': { hanja: '丙', element: '화', polarity: '양', image: '환하게 비추는 태양' },
  '정': { hanja: '丁', element: '화', polarity: '음', image: '따뜻한 온기를 전하는 촛불과 별빛' },
  '무': { hanja: '戊', element: '토', polarity: '양', image: '묵직하게 중심을 지키는 큰 산' },
  '기': { hanja: '己', element: '토', polarity: '음', image: '생명을 길러내는 비옥한 대지' },
  '경': { hanja: '庚', element: '금', polarity: '양', image: '단단하게 다듬어진 바위와 쇠' },
  '신': { hanja: '辛', element: '금', polarity: '음', image: '섬세하게 빛나는 보석' },
  '임': { hanja: '壬', element: '수', polarity: '양', image: '넓고 깊게 흐르는 큰 바다와 강물' },
  '계': { hanja: '癸', element: '수', polarity: '음', image: '조용히 스며드는 맑은 샘물과 봄비' },
};

const JIJI_INFO = {
  '자': { hanja: '子', element: '수', polarity: '양', animal: '쥐' },
  '축': { hanja: '丑', element: '토', polarity: '음', animal: '소' },
  '인': { hanja: '寅', element: '목', polarity: '양', animal: '호랑이' },
  '묘': { hanja: '卯', element: '목', polarity: '음', animal: '토끼' },
  '진': { hanja: '辰', element: '토', polarity: '양', animal: '용' },
  '사': { hanja: '巳', element: '화', polarity: '음', animal: '뱀' },
  '오': { hanja: '午', element: '화', polarity: '양', animal: '말' },
  '미': { hanja: '未', element: '토', polarity: '음', animal: '양' },
  '신': { hanja: '申', element: '금', polarity: '양', animal: '원숭이' },
  '유': { hanja: '酉', element: '금', polarity: '음', animal: '닭' },
  '술': { hanja: '戌', element: '토', polarity: '양', animal: '개' },
  '해': { hanja: '亥', element: '수', polarity: '음', animal: '돼지' },
};

const GENERATES = { '목': '화', '화': '토', '토': '금', '금': '수', '수': '목' };
const CONTROLS = { '목': '토', '토': '수', '수': '화', '화': '금', '금': '목' };

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function pickOne(list, seed) {
  if (!Array.isArray(list) || list.length === 0) return '';
  return list[Math.abs(seed) % list.length];
}

function getTenGod(dayStem, targetStem, isTargetBranch = false) {
  const me = CHEONGAN_INFO[dayStem];
  const target = isTargetBranch ? JIJI_INFO[targetStem] : CHEONGAN_INFO[targetStem];
  if (!me || !target) return '';

  const samePolarity = me.polarity === target.polarity;
  if (me.element === target.element) return samePolarity ? '비견' : '겁재';
  if (GENERATES[me.element] === target.element) return samePolarity ? '식신' : '상관';
  if (CONTROLS[me.element] === target.element) return samePolarity ? '편재' : '정재';
  if (CONTROLS[target.element] === me.element) return samePolarity ? '편관' : '정관';
  if (GENERATES[target.element] === me.element) return samePolarity ? '편인' : '정인';
  return '';
}

function getGongmang(dayGanji) {
  const stems = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const branches = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const sIdx = stems.indexOf(dayGanji[0]);
  const bIdx = branches.indexOf(dayGanji[1]);
  if (sIdx === -1 || bIdx === -1) return '미상';
  const diff = (bIdx - sIdx + 12) % 12;
  const g1 = branches[(diff + 10) % 12];
  const g2 = branches[(diff + 11) % 12];
  return `${g1}${g2}`;
}

function applyTrueSolarTime(year, month, day, hour, minute, longitude = 127.0, yajaMode = 'night') {
  const lonOffsetMinutes = Math.round((longitude - 135.0) * 4);
  const dayOfYear = Math.floor((new Date(year, month - 1, day) - new Date(year, 0, 0)) / 86400000);
  const b = (2 * Math.PI * (dayOfYear - 81)) / 365;
  const eotMinutes = Math.round(9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b));

  const totalOffset = lonOffsetMinutes + eotMinutes;
  const dateObj = new Date(year, month - 1, day, hour, minute + totalOffset);

  let adjYear = dateObj.getFullYear();
  let adjMonth = dateObj.getMonth() + 1;
  let adjDay = dateObj.getDate();
  const adjHour = dateObj.getHours();
  const adjMinute = dateObj.getMinutes();

  if (adjHour === 23 && yajaMode === 'nextDay') {
    const nextDate = new Date(adjYear, adjMonth - 1, adjDay + 1);
    adjYear = nextDate.getFullYear();
    adjMonth = nextDate.getMonth() + 1;
    adjDay = nextDate.getDate();
  }

  return { adjYear, adjMonth, adjDay, adjHour, adjMinute, totalOffsetMinutes: totalOffset };
}

function computeSajuPillars(params) {
  const {
    year,
    month,
    day,
    hour,
    minute = 0,
    calendarType = 'solar',
    isLeapMonth = false,
    unknownTime = false,
    longitude = 127.0,
    yajaMode = 'night',
  } = params;

  let solarYear = Number(year);
  let solarMonth = Number(month);
  let solarDay = Number(day);

  if (calendarType === 'lunar' && manseryeok && typeof manseryeok.lunarToSolar === 'function') {
    const converted = manseryeok.lunarToSolar(solarYear, solarMonth, solarDay, Boolean(isLeapMonth));
    if (converted && converted.year) {
      solarYear = converted.year;
      solarMonth = converted.month;
      solarDay = converted.day;
    }
  }

  const solarTimeInfo = unknownTime
    ? { adjYear: solarYear, adjMonth: solarMonth, adjDay: solarDay, adjHour: 12, adjMinute: 0, totalOffsetMinutes: 0 }
    : applyTrueSolarTime(solarYear, solarMonth, solarDay, Number(hour), Number(minute), Number(longitude), yajaMode);

  let yearGanji = '';
  let monthGanji = '';
  let dayGanji = '';
  let hourGanji = '';
  let engineUsed = 'manseryeok 2.0.0 (KASI 절기 기준)';

  if (manseryeok && typeof manseryeok.calculateSaju === 'function') {
    const res = manseryeok.calculateSaju(
      solarTimeInfo.adjYear,
      solarTimeInfo.adjMonth,
      solarTimeInfo.adjDay,
      unknownTime ? 12 : solarTimeInfo.adjHour,
      unknownTime ? 0 : solarTimeInfo.adjMinute
    );
    yearGanji = res.yearPillar || res.year || '';
    monthGanji = res.monthPillar || res.month || '';
    dayGanji = res.dayPillar || res.day || '';
    hourGanji = unknownTime ? '' : (res.hourPillar || res.timePillar || res.hour || '');
  }

  if (!yearGanji || !monthGanji || !dayGanji) {
    engineUsed = 'KASI 표준 절기·만세력 보정 엔진';
    const stems = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
    const branches = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

    const effYear =
      solarTimeInfo.adjMonth < 2 || (solarTimeInfo.adjMonth === 2 && solarTimeInfo.adjDay < 4)
        ? solarTimeInfo.adjYear - 1
        : solarTimeInfo.adjYear;
    const yStemIdx = (effYear - 4) % 10;
    const yBranchIdx = (effYear - 4) % 12;
    yearGanji = stems[(yStemIdx + 10) % 10] + branches[(yBranchIdx + 12) % 12];

    const solarTermsDay = [6, 4, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];
    let mOrder = solarTimeInfo.adjMonth - 2;
    if (solarTimeInfo.adjDay < solarTermsDay[solarTimeInfo.adjMonth - 1]) mOrder -= 1;
    mOrder = (mOrder + 12) % 12;
    const mBranchIdx = (mOrder + 2) % 12;
    const startMStem = ((yStemIdx % 5) * 2 + 2) % 10;
    const mStemIdx = (startMStem + mOrder) % 10;
    monthGanji = stems[mStemIdx] + branches[mBranchIdx];

    const utc1 = Date.UTC(solarTimeInfo.adjYear, solarTimeInfo.adjMonth - 1, solarTimeInfo.adjDay);
    const utcBase = Date.UTC(1900, 0, 1);
    const diffDays = Math.floor((utc1 - utcBase) / 86400000);
    const dStemIdx = ((diffDays % 10) + 10) % 10;
    const dBranchIdx = (((diffDays + 10) % 12) + 12) % 12;
    dayGanji = stems[dStemIdx] + branches[dBranchIdx];

    if (!unknownTime) {
      const hBranchIdx = Math.floor(((solarTimeInfo.adjHour + 1) % 24) / 2);
      const startHStem = (dStemIdx % 5) * 2;
      const hStemIdx = (startHStem + hBranchIdx) % 10;
      hourGanji = stems[hStemIdx] + branches[hBranchIdx];
    }
  }

  const dayStem = dayGanji[0];

  const formatPillar = (ganji, label) => {
    if (!ganji || ganji.length < 2) return null;
    const stem = ganji[0];
    const branch = ganji[1];
    const sInfo = CHEONGAN_INFO[stem] || { hanja: '', element: '', polarity: '' };
    const bInfo = JIJI_INFO[branch] || { hanja: '', element: '', polarity: '', animal: '' };
    return {
      label,
      ganji,
      hanja: `${sInfo.hanja}${bInfo.hanja}`,
      stem,
      branch,
      stemHanja: sInfo.hanja,
      branchHanja: bInfo.hanja,
      stemElement: sInfo.element,
      branchElement: bInfo.element,
      stemTenGod: label === '일주' ? '일간(나)' : getTenGod(dayStem, stem, false),
      branchTenGod: getTenGod(dayStem, branch, true),
    };
  };

  const pillars = {
    hour: unknownTime ? null : formatPillar(hourGanji, '시주'),
    day: formatPillar(dayGanji, '일주'),
    month: formatPillar(monthGanji, '월주'),
    year: formatPillar(yearGanji, '연주'),
  };

  const elements = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
  [pillars.year, pillars.month, pillars.day, pillars.hour].forEach((p) => {
    if (!p) return;
    if (elements[p.stemElement] !== undefined) elements[p.stemElement] += 1;
    if (elements[p.branchElement] !== undefined) elements[p.branchElement] += 1;
  });

  const totalChars = unknownTime ? 6 : 8;
  const gongmang = getGongmang(dayGanji);
  const dayMasterInfo = CHEONGAN_INFO[dayStem] || { hanja: '', element: '목', polarity: '양', image: '자연의 생명력' };

  return {
    engineUsed,
    solarDate: `${solarTimeInfo.adjYear}-${String(solarTimeInfo.adjMonth).padStart(2, '0')}-${String(solarTimeInfo.adjDay).padStart(2, '0')}`,
    trueSolarTime: unknownTime
      ? '출생시간 미상 (시주 제외 6글자 분석)'
      : `${String(solarTimeInfo.adjHour).padStart(2, '0')}:${String(solarTimeInfo.adjMinute).padStart(2, '0')} (진태양시 ${solarTimeInfo.totalOffsetMinutes >= 0 ? '+' : ''}${solarTimeInfo.totalOffsetMinutes}분 보정)`,
    unknownTime: Boolean(unknownTime),
    dayMaster: `${dayStem}${dayMasterInfo.hanja} (${dayMasterInfo.polarity}${dayMasterInfo.element})`,
    dayStem,
    dayImage: dayMasterInfo.image,
    gongmang,
    totalChars,
    pillars,
    elements,
  };
}

const ELEMENT_TRAITS = {
  '목': {
    strengths: [
      '새로운 판을 짜고 방향을 트는 기획력',
      '막힌 흐름을 뚫고 앞으로 나아가려는 성장 에너지',
      '아이디어를 실제 행동으로 연결하는 추진력',
    ],
    complements: [
      '생각을 현실적인 일정과 마무리에 맞춰 다듬는 호흡',
      '처음의 열정만큼 끝맺음의 디테일을 챙기는 습관',
      '스스로에게 숨 고를 틈을 주는 의식적인 휴식',
    ],
    careers: [
      '기획·브랜딩·콘텐츠 제작·교육 등 새로움을 만드는 분야',
      '초기 세팅과 방향 잡기가 중요한 프로젝트·개발·연구 영역',
      '성장 가능성이 큰 환경에서 아이디어를 제안하는 직무',
    ],
  },
  '화': {
    strengths: [
      '사람들의 시선과 마음을 움직이는 표현력과 온기',
      '분위기를 살리고 아이디어를 빠르게 확산시키는 힘',
      '관심 있는 주제에 깊이 몰입하는 집중력과 생동감',
    ],
    complements: [
      '감정이 앞서 나갈 때 한 박자 쉬며 온도를 낮추는 여유',
      '밖으로 발산한 에너지를 다시 채워 주는 조용한 혼자만의 시간',
      '말과 반응의 속도를 상대의 템포에 맞추는 완급 조절',
    ],
    careers: [
      '홍보·마케팅·디자인·미디어·대외 커뮤니케이션 분야',
      '사람과 직접 소통하며 에너지를 전달하는 서비스·기획 직무',
      '표현력과 감각이 돋보이는 창작·브랜드 경험 설계 영역',
    ],
  },
  '토': {
    strengths: [
      '흔들리지 않는 중심감과 묵직한 현실 감각',
      '서로 다른 입장 사이에서 균형을 잡아 주는 중재력',
      '맡은 일을 끝까지 버텨 내는 신뢰와 안정감',
    ],
    complements: [
      '익숙한 방식만 고집하지 않고 새로운 시도를 열어 두는 유연함',
      '남의 짐까지 대신 떠안지 않도록 경계를 분명히 하는 연습',
      '변화의 흐름을 두려움보다 기회로 바라보는 시선',
    ],
    careers: [
      '행정·운영 기획·조직 관리·공간 및 시스템 조율 분야',
      '장기적인 계획과 안정적인 관리가 필요한 공공·기업·기관 직무',
      '사람과 자원을 연결해 기반을 다지는 코디네이션 영역',
    ],
  },
  '금': {
    strengths: [
      '핵심을 빠르게 가려 내는 판단력과 분명한 기준',
      '어지러운 상황을 정리하고 결론을 내리는 결단력',
      '약속과 원칙을 중시하며 완성도를 끌어올리는 힘',
    ],
    complements: [
      '스스로와 타인의 실수에 조금 더 관대해지는 마음의 여백',
      '논리적 정답보다 상대가 느끼는 감정의 결을 살피는 시간',
      '완벽한 조건이 갖춰질 때까지 미루지 않는 가벼운 시도',
    ],
    careers: [
      '데이터·재무·법무·검토·품질/기준 관리 등 정밀함이 필요한 분야',
      '명확한 규칙과 구조 속에서 성과를 내는 분석·전략 직무',
      '마무리와 정돈, 검증 역량이 빛나는 전문·기술 영역',
    ],
  },
  '수': {
    strengths: [
      '이면의 맥락과 사람의 마음을 읽어 내는 통찰력',
      '상황이 바뀌어도 물 흐르듯 스며드는 적응력과 유연함',
      '혼자만의 사색을 통해 깊이 있는 해답을 길어 올리는 힘',
    ],
    complements: [
      '머릿속 시뮬레이션에서 멈추지 않고 첫발을 내딛는 실행력',
      '생각이 많아질 때 몸을 움직이거나 짧은 행동으로 전환하는 습관',
      '속내를 전부 감추기보다 신뢰할 수 있는 사람에게 나누는 대화',
    ],
    careers: [
      '리서치·전략 기획·상담·심리·IT/디지털 플랫폼 분야',
      '복잡한 정보를 엮어 새로운 해법을 찾는 분석·기획 직무',
      '유연한 사고와 깊이 있는 탐구가 요구되는 전문 영역',
    ],
  },
};

function generateSajuReading(name, chart, gender = '미지정') {
  const displayName = (name && String(name).trim()) || '방문자';
  const sortedElements = Object.entries(chart.elements).sort((a, b) => b[1] - a[1]);
  const dominant = sortedElements[0];
  const secondEl = sortedElements[1] || sortedElements[0];
  const lacking = sortedElements[sortedElements.length - 1];

  const domTrait = ELEMENT_TRAITS[dominant[0]] || ELEMENT_TRAITS['토'];
  const lackTrait = ELEMENT_TRAITS[lacking[0]] || ELEMENT_TRAITS['수'];

  const monthGanji = chart.pillars.month?.ganji || '';
  const monthTenGod = chart.pillars.month?.stemTenGod || '비견';
  const dayGanji = chart.pillars.day?.ganji || '';
  const dayBranch = `${chart.pillars.day?.branch || ''}${chart.pillars.day?.branchHanja || ''}`;
  const dayBranchTenGod = chart.pillars.day?.branchTenGod || '비견';
  const hourInfo = chart.pillars.hour
    ? `${chart.pillars.hour.ganji}(${chart.pillars.hour.stemTenGod})`
    : '출생시간 미상';

  const seed = hashString(
    `${displayName}|${gender}|${chart.solarDate}|${chart.dayMaster}|${monthGanji}|${dayGanji}|${hourInfo}|${JSON.stringify(chart.elements)}`
  );

  const domStrength = pickOne(domTrait.strengths, seed);
  const lackComplement = pickOne(lackTrait.complements, seed >> 3);
  const domCareer = pickOne(domTrait.careers, seed >> 5);

  const personalityOpeners = [
    `${displayName}님의 일간은 ${chart.dayMaster}으로, '${chart.dayImage}'의 결을 지니고 있어요.`,
    `${displayName}님의 중심 축인 일간 ${chart.dayMaster}은 '${chart.dayImage}'처럼 고유한 리듬을 보여줘요.`,
    `명식의 기준이 되는 일간 ${chart.dayMaster}을 보면 ${displayName}님은 '${chart.dayImage}'에 가까운 성향을 띠고 있어요.`,
  ];

  const personalityMiddles = [
    `여기에 ${dominant[0]}(${dominant[1]}개) 기운이 두드러져 ${domStrength}이 자연스럽게 드러납니다.`,
    `오행 중 ${dominant[0]}(${dominant[1]}개)가 앞장서면서 ${domStrength} 쪽으로 힘이 실리는 구조예요.`,
    `${dominant[0]}(${dominant[1]}개)와 ${secondEl[0]}(${secondEl[1]}개)의 흐름이 어우러져 ${domStrength}이 돋보입니다.`,
  ];

  const personalityClosers = [
    `겉으로는 차분해 보여도 속으로는 자신만의 기준을 단단히 세워 두는 편이에요.`,
    `상황을 대충 넘기기보다 스스로 납득이 가야 마음이 움직이는 성향이 강합니다.`,
    `필요할 때는 집중력을 끌어올리고, 불필요한 소란에서는 한 걸음 물러서는 균형 감각이 있어요.`,
  ];

  const strengthOpeners = [
    `가장 큰 무기인 ${dominant[0]}(${dominant[1]}개) 기운은 ${domStrength}을 만들어 내는 원동력이 됩니다.`,
    `${dominant[0]} 기운이 살아 있을 때 ${displayName}님은 ${domStrength}을 가장 선명하게 발휘해요.`,
    `명식에서 ${dominant[0]}가 차지하는 비중(${dominant[1]}개) 덕분에 ${domStrength}이 뚜렷한 강점으로 작동합니다.`,
  ];

  const strengthClosers = [
    `반면 상대적으로 약한 ${lacking[0]}(${lacking[1]}개) 기운을 보완하려면 ${lackComplement}을 챙겨 주는 것이 좋아요.`,
    `흐름을 더 매끄럽게 만들려면 부족한 ${lacking[0]}(${lacking[1]}개) 요소 대신 ${lackComplement}에 마음을 써 보세요.`,
    `여기에 ${lacking[0]}(${lacking[1]}개) 기운을 채워 주는 ${lackComplement}이 더해지면 기복이 한층 줄어듭니다.`,
  ];

  const relationshipOpeners = [
    `관계와 내면의 자리를 보는 일지 ${dayBranch}(${dayBranchTenGod})를 보면, 사람 수보다 깊이와 신뢰를 중시하는 편이에요.`,
    `일지 ${dayBranch}(${dayBranchTenGod})의 흐름상 ${displayName}님은 처음부터 마음을 다 열기보다 천천히 결을 확인하며 가까워져요.`,
    `${dayBranch}(${dayBranchTenGod}) 일지의 특성상 편한 사람에게는 진심을 다하지만, 관계의 피로도가 쌓이면 혼자만의 시간을 찾게 됩니다.`,
  ];

  const relationshipClosers = [
    `마음을 다독이며 필요한 말을 제때 꺼내 놓을 때 관계의 오해가 훨씬 줄어듭니다.`,
    `상대의 의도를 혼자 짐작하기보다 짧은 대화로 확인하는 습관이 관계를 더 단단하게 만들어요.`,
    `거리 조절만 잘해도 주변 사람들과 오래도록 편안한 인연을 이어 갈 수 있습니다.`,
  ];

  const careerOpeners = [
    `사회적 활동과 역할을 비추는 월주 ${monthGanji}(${monthTenGod})를 보면, ${domCareer}에서 역량이 잘 살아납니다.`,
    `월주 ${monthGanji}(${monthTenGod})의 기운과 일간의 결을 함께 보면 ${domCareer} 쪽에서 성취감을 느끼기 쉬워요.`,
    `일하는 방식을 살피면 ${domCareer}처럼 자신의 판단과 기준을 녹여 낼 수 있는 환경이 잘 맞습니다.`,
  ];

  const careerClosers = [
    `단순 반복에 갇히기보다 스스로 의미를 부여할 수 있는 목표가 있을 때 몰입도가 높아집니다.`,
    `초반에 방향과 기준을 명확히 세워 두면 중후반으로 갈수록 속도가 붙는 타입이에요.`,
    `내 페이스를 지킬 수 있는 업무 리듬을 만드는 것이 장기적인 성과로 이어집니다.`,
  ];

  const loveOpeners = [
    `연애에서는 말의 화려함보다 일관된 태도와 세심한 배려에서 애정을 느끼는 경향이 있어요.`,
    `마음이 움직이기까지 시간이 걸릴 수는 있지만, 한 번 마음을 준 뒤에는 쉽게 흔들리지 않는 편입니다.`,
    `설렘과 안정감 사이에서 균형을 찾는 것이 중요하며, 서로의 생활 리듬을 존중할 때 애정이 깊어집니다.`,
  ];

  const loveClosers = [
    `서운함을 쌓아 두기보다 가벼운 표현으로 바로 공유할 때 관계가 훨씬 건강하게 유지돼요.`,
    `상대에게 맞추기만 하기보다 내가 편안한 방식도 자연스럽게 보여 주는 것이 좋습니다.`,
    `함께 있을 때 긴장이 풀리고 말이 편해지는 상대와 오래 호흡이 맞습니다.`,
  ];

  const fortune2026List = [
    `2026년 병오(丙午)년은 화(火)의 기운이 활발히 움직이며 그동안 쌓아 온 준비와 경험이 드러나기 쉬운 해예요. 상반기에는 기반과 기준을 단단히 다지고, 하반기에는 찾아오는 제안이나 변화 중 나에게 맞는 것을 골라 과감히 움직여 보세요.`,
    `2026년 병오(丙午)년은 활동성과 변화의 바람이 강하게 부는 시기입니다. 조급함만 앞세우기보다 우선순위를 분명히 정해 움직이면 ${displayName}님만의 페이스로 의미 있는 결실을 만들 수 있어요.`,
    `2026년 병오(丙午)년에는 드러남과 추진력의 기운이 커지면서 새로운 국면을 맞기 쉽습니다. 불필요한 소모는 줄이고 핵심 과제와 소중한 사람에게 에너지를 집중해 보세요.`,
  ];

  return {
    innatePersonality: `${pickOne(personalityOpeners, seed)} ${pickOne(personalityMiddles, seed + 2)} ${pickOne(personalityClosers, seed + 4)}`,
    strengthsAndImprovements: `${pickOne(strengthOpeners, seed + 7)} ${pickOne(strengthClosers, seed + 11)}`,
    relationships: `${pickOne(relationshipOpeners, seed + 13)} ${pickOne(relationshipClosers, seed + 17)}`,
    careerAndPath: `${pickOne(careerOpeners, seed + 19)} ${pickOne(careerClosers, seed + 23)}`,
    loveStyle: `${pickOne(loveOpeners, seed + 29)} ${pickOne(loveClosers, seed + 31)}`,
    yearlyFortune2026: pickOne(fortune2026List, seed + 37),
  };
}

const TAROT_ARCHETYPES = {
  '0 The Fool': {
    meaning: '틀에 얽매이지 않고 새로운 출발선 위에 서는 순수한 시작과 모험의 상징',
    nuance: '정해진 답보다 직접 겪어 보며 감각을 익히는 가벼운 발걸음',
    summaryTag: '틀을 벗어난 새로운 시작',
  },
  'I The Magician': {
    meaning: '가진 자원과 의지를 한데 모아 현실로 구현해 내는 주도성과 실행력',
    nuance: '머릿속 구상을 실제 말과 행동으로 꺼내 놓는 능동적인 힘',
    summaryTag: '주도적인 실행과 구현',
  },
  'II The High Priestess': {
    meaning: '겉으로 드러난 소음보다 내면의 직관과 조용한 관찰이 길을 여는 상징',
    nuance: '성급한 판단을 멈추고 속마음과 숨은 맥락을 읽어 내는 고요함',
    summaryTag: '차분한 관조와 직관',
  },
  'III The Empress': {
    meaning: '돌봄, 풍요, 감각적인 안정감 속에서 싹을 틔우는 따뜻한 성장의 상징',
    nuance: '조급히 재촉하기보다 마음이 머물고 자랄 수 있는 토양을 만드는 힘',
    summaryTag: '자연스러운 성장과 풍요',
  },
  'IV The Emperor': {
    meaning: '원칙, 책임감, 구조와 질서를 세워 흔들리지 않는 기반을 만드는 상징',
    nuance: '분명한 기준선과 현실적인 계획으로 상황을 단단히 붙잡는 힘',
    summaryTag: '원칙과 구조의 확립',
  },
  'V The Hierophant': {
    meaning: '전통적 가치, 배움, 조언, 신뢰할 수 있는 기준과 맥락을 따르는 상징',
    nuance: '검증된 방식이나 믿을 만한 조언 속에서 방향의 힌트를 찾는 태도',
    summaryTag: '신뢰와 검증된 기준',
  },
  'VI The Lovers': {
    meaning: '진심 어린 끌림, 관계의 조화, 마음이 향하는 쪽을 고르는 선택의 상징',
    nuance: '타인의 시선보다 내 마음이 진정으로 원하는 가치와 연결을 확인하는 순간',
    summaryTag: '가치관에 따른 진심 어린 선택',
  },
  'VII The Chariot': {
    meaning: '목표를 향해 나아가는 추진력과 상반된 감정을 다잡아 몰고 가는 의지',
    nuance: '흔들리는 마음을 추스르고 한 방향으로 속도를 내는 집중력',
    summaryTag: '집중력을 동반한 돌파',
  },
  'VIII Strength': {
    meaning: '거친 힘이나 억누름이 아니라 다정함과 인내로 마음을 다스리는 내면의 강인함',
    nuance: '감정과 상황을 억지로 찍어 누르기보다 부드럽게 감싸 안는 단단함',
    summaryTag: '부드러운 인내와 내면의 중심',
  },
  'IX The Hermit': {
    meaning: '혼자만의 시간 속에서 본질과 해답을 조용히 찾아가는 성찰의 상징',
    nuance: '분주한 자리에서 한 발 물러나 나만의 속도와 기준을 점검하는 시간',
    summaryTag: '깊은 성찰과 내면 탐색',
  },
  'X Wheel of Fortune': {
    meaning: '국면이 바뀌고 흐름의 국면 전환이 찾아오는 순환과 타이밍의 상징',
    nuance: '내 힘만으로 통제하기 어려운 변화의 물결 속에서 흐름을 타는 감각',
    summaryTag: '국면의 전환과 타이밍',
  },
  'XI Justice': {
    meaning: '원인과 결과, 균형과 책임, 냉정한 사실 확인과 공정한 판단의 상징',
    nuance: '감정에 치우치지 않고 주고받은 무게와 현실의 조건을 정확히 비추는 시선',
    summaryTag: '객관적 균형과 명료한 판단',
  },
  'XII The Hanged Man': {
    meaning: '익숙한 방식에서 한 걸음 멈춰 서서 세상을 거꾸로·새롭게 바라보는 전환의 상징',
    nuance: '당장 앞으로 밀어붙이기보다 멈춤과 관점 전환 속에서 다른 해법을 발견하는 국면',
    summaryTag: '관점의 전환과 의도된 멈춤',
  },
  'XIII Death': {
    meaning: '끝맺음과 정리 끝에 새로운 국면이 열리는 근본적인 변화와 전환의 상징',
    nuance: '예전 방식이나 끝난 흐름을 깔끔히 떠나보내고 다음 단계로 넘어가는 문턱',
    summaryTag: '낡은 흐름의 정리와 재편',
  },
  'XIV Temperance': {
    meaning: '서로 다른 요소들을 알맞게 섞어 조화와 균형을 맞추는 조율의 상징',
    nuance: '극단으로 치우치지 않고 호흡과 온도를 맞춰 가며 안정감을 찾는 과정',
    summaryTag: '조율과 완만한 균형',
  },
  'XV The Devil': {
    meaning: '집착, 욕망, 얽매임, 혹은 스스로를 가두고 있는 패턴을 비추는 상징',
    nuance: '놓지 못하고 붙잡고 있는 집착이나 습관의 실체를 직면하게 만드는 흐름',
    summaryTag: '집착의 자각과 해방의 실마리',
  },
  'XVI The Tower': {
    meaning: '예상치 못한 흔들림이나 기존 틀의 균열을 통해 진짜 본질이 드러나는 상징',
    nuance: '억지로 붙잡고 있던 허상이나 낡은 구조가 흔들리며 재정비가 시작되는 국면',
    summaryTag: '기존 틀의 해체와 각성',
  },
  'XVII The Star': {
    meaning: '어두운 밤하늘에서 길을 밝혀 주는 희망, 영감, 맑은 회복과 방향 감각의 상징',
    nuance: '지친 마음을 다독이며 멀리서도 꺼지지 않는 희망과 진심의 불빛을 비추는 기운',
    summaryTag: '고요한 희망과 방향의 회복',
  },
  'XVIII The Moon': {
    meaning: '불확실성, 그림자, 상상과 불안이 뒤섞인 흐릿한 밤길의 상징',
    nuance: '확실하지 않은 추측이나 감정의 파도가 커질 수 있어 차분히 윤곽을 기다리는 시기',
    summaryTag: '모호함 속 내면의 신호 탐색',
  },
  'XIX The Sun': {
    meaning: '구름이 걷히고 환하게 드러나는 명료함, 활기, 성취와 온기의 상징',
    nuance: '숨겨져 있던 것들이 선명해지고 마음이 밝고 따뜻하게 살아나는 흐름',
    summaryTag: '명쾌한 확신과 밝은 전개',
  },
  'XX Judgement': {
    meaning: '지나온 시간을 되돌아보며 부름에 응답하고 새로운 기준으로 깨어나는 상징',
    nuance: '과거의 경험을 정리해 의미를 매기고 다음 단계로 넘어갈 준비를 마치는 순간',
    summaryTag: '성찰을 통한 결단과 도약',
  },
  'XXI The World': {
    meaning: '하나의 큰 사이클이 완성되고 조화로운 매듭이 지어지는 완성과 통합의 상징',
    nuance: '흩어져 있던 조각들이 제자리를 찾으며 한 단계의 마무리를 실감하는 흐름',
    summaryTag: '하나의 완성 및 새로운 확장',
  },
};

const CATEGORY_LENSES = {
  '연애 · 인연': {
    focus: '두 사람 사이의 감정 온도와 관계의 거리감',
    cardHook: '상대의 진심과 관계의 호흡을 살필 때,',
    summaryContext: '마음의 거리와 관계의 흐름 속에서',
    adviceSuffix: '상대의 반응을 추측하기보다 내가 어떤 온도로 마음을 건네고 싶은지 먼저 차분히 정해 보세요.',
  },
  '진로 · 학업': {
    focus: '방향 설정, 준비의 밀도, 그리고 현실적인 선택',
    cardHook: '앞으로의 방향과 실행 기준을 세울 때,',
    summaryContext: '성장과 진로의 방향을 가늠하는 과정에서',
    adviceSuffix: '멀리 있는 완성형을 한 번에 잡으려 하기보다 오늘 당장 실행할 수 있는 가장 작은 기준부터 세워 보세요.',
  },
  '금전 · 현실': {
    focus: '자원의 균형, 현실적 판단, 그리고 안정적인 관리',
    cardHook: '현실적인 조건과 자원의 흐름을 점검할 때,',
    summaryContext: '현실적인 기반과 안정감을 다지는 흐름에서',
    adviceSuffix: '감정적인 지출이나 성급한 판단을 잠시 멈추고 숫자와 우선순위를 차분히 정리해 두는 편이 유리합니다.',
  },
  '마음 · 인간관계': {
    focus: '내면의 감정 정리, 경계 설정, 그리고 마음의 회복',
    cardHook: '내 마음의 균형과 주변과의 경계를 돌아볼 때,',
    summaryContext: '감정의 결을 다독이고 관계의 균형을 찾는 과정에서',
    adviceSuffix: '타인의 기대에 맞추느라 소모된 에너지를 회수하고 내 마음이 편안해지는 거리부터 지켜 주세요.',
  },
  default: {
    focus: '현재 상황의 핵심 흐름과 나의 태도',
    cardHook: '지금 놓인 상황의 결을 읽어볼 때,',
    summaryContext: '현재 마주한 흐름 속에서',
    adviceSuffix: '조급히 결론을 내리기보다 지금 내 손에 쥔 선택지 중 가장 마음이 놓이는 한 걸음부터 내디뎌 보세요.',
  },
};

function generateTarotReading(category, question, cards = []) {
  const safeCards = Array.isArray(cards) ? cards : [];
  const cardNames = safeCards.map((c) => c.name).join(' · ');
  const trimmedQuestion = question && String(question).trim();
  const userTopic = trimmedQuestion ? `'${trimmedQuestion}'` : `'${category}' 흐름`;
  const lens = CATEGORY_LENSES[category] || CATEGORY_LENSES.default;

  const seed = hashString(`${category}|${question}|${cardNames}|${Date.now() % 97}`);

  const enriched = safeCards.map((c, idx) => {
    const cSeed = seed + idx * 17 + hashString(c.name || '');
    const arch = TAROT_ARCHETYPES[c.name] || {
      meaning: c.keywords || '핵심 상징과 흐름',
      nuance: c.keywords || '상황을 바라보는 새로운 시각',
      summaryTag: c.name || '현재 흐름',
    };
    return { ...c, arch, cSeed };
  });

  const positionContexts = {
    '과거의 실마리': [
      '과거의 실마리 자리에서는 지금까지 걸어온 시간 속에서 어떤 장면이나 태도가 오늘의 판단 기준이 되었는지를 보여줘요.',
      '과거의 실마리 자리는 그동안 쌓아 온 경험과 마음의 결이 지금의 상황을 만든 출발점이 어디였는지를 짚어 줍니다.',
    ],
    '현재의 중심': [
      '현재의 중심 자리에서는 지금 이 순간 가장 크게 작동하는 마음의 상태와 마주한 현실의 축이 무엇인지를 비춰 줘요.',
      '현재의 중심 자리는 지금 내 안에서 어떤 감정이 앞서고, 무엇을 기준으로 삼아야 하는지 현재 위치를 알려줍니다.',
    ],
    '다가올 흐름': [
      '다가올 흐름 자리에서는 앞으로 어떤 국면이 열릴지, 어떤 태도로 움직일 때 길이 자연스럽게 이어질지를 보여줘요.',
      '다가올 흐름 자리는 앞으로 마주하게 될 변화의 결을 미리 비추며 어디에 힘을 실어야 할지 가늠하게 해 줘요.',
    ],
  };

  const cardReadings = enriched.map((item) => {
    const posLines = positionContexts[item.position] || positionContexts['현재의 중심'];
    const posIntro = pickOne(posLines, item.cSeed);

    const cardExplainVariants = [
      `${lens.cardHook} ${item.name} 카드는 ${item.arch.meaning}을 뜻해요. ${item.arch.nuance}이 맞물리면서 이 자리에 담긴 의미를 더 선명하게 드러냅니다.`,
      `${lens.cardHook} 이 자리에 놓인 ${item.name}은 ${item.arch.meaning}을 담고 있어요. 지금은 ${item.arch.nuance} 쪽에 눈을 두고 상황을 읽어 보는 것이 자연스러워요.`,
      `${lens.cardHook} ${item.name}이 상징하는 바는 ${item.arch.meaning}에 가까워요. ${item.arch.nuance}을 떠올리며 지금의 상황과 연결해 보면 실마리가 잡힙니다.`,
    ];

    return {
      position: item.position,
      cardName: item.name,
      interpretation: `${posIntro} ${pickOne(cardExplainVariants, item.cSeed >> 3)}`,
    };
  });

  const [first, second, third] = enriched;
  const tagFlow = enriched.length > 0
    ? enriched.map((item) => `‘${item.arch.summaryTag}’`).join(' → ')
    : `'${category}' 흐름`;

  const summaryLeads = [
    `${userTopic}을 두고 마주한 세 장의 카드는 ${lens.summaryContext} 지금 상황이 어떤 국면으로 이어지고 있는지 입체적으로 보여줘요.`,
    `${lens.summaryContext} ${userTopic}에 대해 뽑힌 ${cardNames || '카드들'}은 지나온 자리에서부터 지금의 중심, 앞으로의 움직임까지 한 줄기로 이어 줍니다.`,
    `${userTopic}을 중심으로 ${lens.summaryContext} 세 장의 카드는 ${tagFlow}로 이어지는 궤적을 그리며 ${lens.focus}을 비춰 줘요.`,
  ];

  const summaryFocusLine = second
    ? `특히 ${lens.focus}을 기준으로 '${second.name}' 카드가 전하는 중심축을 살필 때 다음 흐름이 한결 선명해집니다.`
    : `특히 ${lens.focus}을 차분히 짚어 볼 때 다음 흐름이 한결 선명해집니다.`;

  const adviceCandidates = [
    `세 장의 카드가 가리키는 자리별 의미를 한 번에 다 해결하려 하기보다, 지금 가장 마음이 걸리는 한 가지부터 차분히 풀어 가 보세요. ${lens.adviceSuffix}`,
    `상대의 반응이나 외부 조건을 단정 짓기보다, 지금 내가 어떤 태도로 서 있는지 점검할 때 흐름이 한결 편안해집니다. ${lens.adviceSuffix}`,
    `이미 지나온 일은 오늘을 비추는 단서로만 삼고, 지금 내 손으로 선택할 수 있는 작은 행동에 집중해 보세요. ${lens.adviceSuffix}`,
    `서둘러 결론을 내리기보다 각 카드가 비추는 상황의 결을 있는 그대로 받아들이며 나만의 호흡을 지켜 보세요. ${lens.adviceSuffix}`,
  ];

  const focusAdviceLead = second && third
    ? `지금은 '${second.name}' 카드가 가리키는 중심을 단단히 잡으면서 '${third.name}'의 흐름을 맞이할 준비를 할 때입니다. `
    : '';

  return {
    summary: `${pickOne(summaryLeads, seed)} ${summaryFocusLine}`,
    cardReadings,
    advice: `${focusAdviceLead}${pickOne(adviceCandidates, seed + 29)}`,
  };
}

async function generateWithGeminiIfAvailable(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.9,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    return JSON.parse(text);
  } catch (err) {
    console.warn('[Gemini Fallback] AI 응답 파싱/호출 실패, 내장 변주 엔진으로 대체합니다:', err.message);
    return null;
  }
}

app.post('/api/saju/analyze', async (req, res) => {
  try {
    const { name = '방문자', gender = '미지정', ...birthParams } = req.body;
    const chart = computeSajuPillars(birthParams);
    const fallbackInterpretation = generateSajuReading(name, chart, gender);

    const aiData = await generateWithGeminiIfAvailable(
      `당신은 한국 전통 명리학을 현대적이고 따뜻하게 풀어내는 상담가입니다.
매번 똑같은 문장 틀이나 상투적인 표현을 피하고, 아래 확정된 사주 명식과 오행 비율의 특징에 맞춰 자연스럽고 다채로운 한국어로 6개 항목을 작성해 주세요.
반드시 JSON 객체만 출력하세요. 키는 innatePersonality, strengthsAndImprovements, relationships, careerAndPath, loveStyle, yearlyFortune2026 입니다.

이름: ${name} (${gender})
양력/진태양시: ${chart.solarDate} / ${chart.trueSolarTime}
일간: ${chart.dayMaster} (${chart.dayImage})
연주/월주/일주/시주: ${chart.pillars.year?.ganji || '-'} / ${chart.pillars.month?.ganji || '-'} / ${chart.pillars.day?.ganji || '-'} / ${chart.pillars.hour?.ganji || '미상'}
오행 분포: ${JSON.stringify(chart.elements)}`
    );

    const interpretation =
      aiData &&
      aiData.innatePersonality &&
      aiData.strengthsAndImprovements &&
      aiData.relationships &&
      aiData.careerAndPath &&
      aiData.loveStyle &&
      aiData.yearlyFortune2026
        ? aiData
        : fallbackInterpretation;

    return res.json({ chart, interpretation });
  } catch (error) {
    console.error('Saju analyze error:', error);
    return res.status(500).json({ error: '사주 분석 중 오류가 발생했습니다.', detail: error.message });
  }
});

app.post('/api/tarot/reading', async (req, res) => {
  try {
    const { category = '오늘의 흐름', question = '', cards = [] } = req.body;
    const fallbackReading = generateTarotReading(category, question, cards);
    const lens = CATEGORY_LENSES[category] || CATEGORY_LENSES.default;

    const aiData = await generateWithGeminiIfAvailable(
      `당신은 섬세하고 현실적인 타로 리더입니다.
'정방향은 ~이고 역방향은 ~다'처럼 정방향/역방향 설명을 앞세우거나 기계적으로 나열하지 마세요.
대신 각 카드가 놓인 자리(과거의 실마리, 현재의 중심, 다가올 흐름)가 뜻하는 의미와, 그 자리에 뽑힌 카드(예: The Star, The Hanged Man 등)가 어떤 상징·심리·상황으로 작용하는지를 자연스럽고 입체적인 한국어로 설명해 주세요.
선택된 상담 분야(${category})의 핵심 관점(${lens.focus})을 자연스럽게 녹여 내고, summary와 cardReadings의 문장이 똑같이 중복되지 않게 구성하세요.
반드시 JSON 객체만 출력하세요. 키는 summary, cardReadings(배열: { position, cardName, interpretation }), advice 입니다.

상담 분야: ${category}
질문: ${question || `${category}에 대한 현재 흐름`}
뽑힌 카드: ${JSON.stringify(cards)}`
    );

    const reading =
      aiData && aiData.summary && Array.isArray(aiData.cardReadings) && aiData.advice
        ? aiData
        : fallbackReading;

    return res.json(reading);
  } catch (error) {
    console.error('Tarot reading error:', error);
    return res.status(500).json({ error: '타로 해석 중 오류가 발생했습니다.', detail: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`✦ Destiny Lab Atelier Server running on http://localhost:${PORT}`);
});

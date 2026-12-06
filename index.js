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
    strength: '새로운 시작을 여는 기획력과 성장 추진력',
    complement: '생각을 현실적인 결과로 다듬고 호흡을 고르는 여유',
    career: '기획, 교육, 콘텐츠, 브랜딩, 연구 개발 분야',
  },
  '화': {
    strength: '주변을 밝히는 표현력과 빠른 실행력',
    complement: '감정의 온도를 가라앉히고 내실을 다지는 휴식',
    career: '홍보, 디자인, 강연, 서비스 기획, 대외 소통 분야',
  },
  '토': {
    strength: '흔들림 없는 중심과 신뢰감, 묵직한 책임감',
    complement: '익숙한 틀을 넘어 새로운 변화를 유연하게 받아들이는 시도',
    career: '행정, 조직 관리, 공간·운영 기획, 조율 분야',
  },
  '금': {
    strength: '명확한 판단력과 결단력, 마무리를 짓는 원칙',
    complement: '타인의 속도와 감정의 여백을 부드럽게 감싸는 유연함',
    career: '법무, 금융, 데이터 분석, 공학, 품질·기준 관리 분야',
  },
  '수': {
    strength: '깊은 통찰력과 유연한 적응력, 흐름을 읽는 지혜',
    complement: '아이디어를 실제 행동과 루틴으로 옮기는 실천력',
    career: '전략 기획, 상담·심리, IT·플랫폼, 학술 연구 분야',
  },
};

function generateSajuReading(name, chart) {
  const sortedElements = Object.entries(chart.elements).sort((a, b) => b[1] - a[1]);
  const dominant = sortedElements[0];
  const lacking = sortedElements[sortedElements.length - 1];
  const domTrait = ELEMENT_TRAITS[dominant[0]] || ELEMENT_TRAITS['토'];
  const lackTrait = ELEMENT_TRAITS[lacking[0]] || ELEMENT_TRAITS['수'];

  const monthTenGod = chart.pillars.month?.stemTenGod || '비견';
  const dayBranch = `${chart.pillars.day?.branch || ''}${chart.pillars.day?.branchHanja || ''}`;
  const dayBranchTenGod = chart.pillars.day?.branchTenGod || '비견';

  return {
    innatePersonality: `${name}님의 일간은 ${chart.dayMaster}으로, '${chart.dayImage}'에 비유할 수 있어요. ${dominant[0]}(${dominant[1]}개) 기운이 두드러져 ${domTrait.strength}이 기본 결로 나타납니다. 스스로 세운 기준을 차분히 지켜 나가는 편이에요.`,
    strengthsAndImprovements: `'${dominant[0]}' 기운이 주는 집중력과 추진력이 큰 강점이에요. 부족한 '${lacking[0]}(${lacking[1]}개)' 기운을 채우려면 ${lackTrait.complement}을 의식해 보세요. 작은 성취도 스스로 인정해 줄 때 흐름이 더 매끄러워집니다.`,
    relationships: `내면과 관계의 자리를 보는 일지 ${dayBranch}(${dayBranchTenGod})를 보면, 넓은 모임보다 마음이 통하는 깊은 인연을 아끼는 편이에요. 속마음을 혼자 삼키기보다 담백하게 꺼내 놓을 때 관계가 더 편안해집니다.`,
    careerAndPath: `사회적 역할을 비추는 월주(${chart.pillars.month?.ganji})에 '${monthTenGod}' 기운이 있어, 체계와 전문성을 쌓을 때 힘이 납니다. ${domTrait.career}처럼 장점을 살릴 수 있는 자리에서 안정감이 커져요.`,
    loveStyle: `연애에서는 급하게 달아오르기보다 천천히 신뢰를 쌓으며 마음을 여는 편이에요. 말보다 세심한 행동과 서로의 페이스를 존중하는 태도가 잘 맞습니다.`,
    yearlyFortune2026: `2026년 병오(丙午)년은 밝고 활발한 화(火)의 기운이 흐르며 준비한 역량을 드러내기 좋은 해예요. 상반기에는 기준을 정돈하고, 하반기에는 새로운 기회나 변화에 유연하게 움직여 보세요.`,
  };
}

function generateTarotReading(category, question, cards = []) {
  const safeCards = Array.isArray(cards) ? cards : [];
  const reversedCount = safeCards.filter((c) => c.isReversed).length;
  const cardNames = safeCards.map((c) => c.name).join(', ');

  const flowTone =
    reversedCount === 0
      ? '정방향 흐름이 중심을 잡아 주어 생각한 방향이 자연스럽게 이어지기 좋아요.'
      : reversedCount >= 2
      ? '역방향이 함께 나온 만큼, 서두르기보다 속도와 기준을 한 번 점검해 보면 좋아요.'
      : '정방향과 역방향이 함께 보여 외부 기회와 내면 정리를 균형 있게 맞추는 것이 핵심이에요.';

  const userTopic = question && question.trim() ? `'${question.trim()}'` : `'${category}'`;

  return {
    summary: `${userTopic}에 대해 뽑은 ${cardNames} 카드는 현재 흐름이 새로운 전환점으로 향하고 있음을 보여줘요. ${flowTone}`,
    cardReadings: safeCards.map((c, idx) => {
      const directionText = c.isReversed
        ? `${c.name}(역방향)은 '${c.keywords}'의 기운을 안으로 다듬고 재정비하라는 신호예요.`
        : `${c.name}(정방향)은 '${c.keywords}'의 에너지가 자연스럽게 힘을 실어 주고 있음을 뜻해요.`;

      const positionLine =
        idx === 0
          ? '지금까지의 경험과 선택이 오늘의 중요한 밑거름이 되고 있어요.'
          : idx === 1
          ? '지금은 주변 눈치보다 내면의 기준을 분명히 세우는 것이 우선이에요.'
          : '앞으로의 흐름 속에서 작은 단서를 차분히 이어 가면 안정적인 답에 닿을 수 있어요.';

      return {
        position: c.position,
        cardName: c.name,
        interpretation: `${directionText} ${positionLine}`,
      };
    }),
    advice:
      reversedCount > 0
        ? '완벽한 타이밍을 기다리기보다 오늘 할 수 있는 작은 선택 하나부터 가볍게 시작해 보세요.'
        : '지금 마음이 향하는 방향을 믿고 차분히 한 걸음씩 나아가 보세요.',
  };
}

app.post('/api/saju/analyze', (req, res) => {
  try {
    const { name = '방문자', gender = '미지정', ...birthParams } = req.body;
    const chart = computeSajuPillars(birthParams);
    const interpretation = generateSajuReading(name, chart);
    return res.json({ chart, interpretation });
  } catch (error) {
    console.error('Saju analyze error:', error);
    return res.status(500).json({ error: '사주 분석 중 오류가 발생했습니다.', detail: error.message });
  }
});

app.post('/api/tarot/reading', (req, res) => {
  try {
    const { category = '오늘의 흐름', question = '', cards = [] } = req.body;
    const reading = generateTarotReading(category, question, cards);
    return res.json(reading);
  } catch (error) {
    console.error('Tarot reading error:', error);
    return res.status(500).json({ error: '타로 해석 중 오류가 발생했습니다.', detail: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`✦ Destiny Lab Atelier Server running on http://localhost:${PORT}`);
});
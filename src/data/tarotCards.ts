export interface TarotCardData {
  id: number;
  name: string;
  koreanName: string;
  numeral: string;
  symbol: string;
  uprightKeywords: string;
  reversedKeywords: string;
}

export const MAJOR_ARCANA: TarotCardData[] = [
  { id: 0, name: 'The Fool', koreanName: '광대', numeral: '0', symbol: '✦', uprightKeywords: '새로운 시작, 순수한 모험, 자유로운 가능성', reversedKeywords: '무모한 결정, 준비 부족, 망설임' },
  { id: 1, name: 'The Magician', koreanName: '마법사', numeral: 'I', symbol: '∞', uprightKeywords: '창조력, 실행력, 가진 자원의 완벽한 활용', reversedKeywords: '자신감 저하, 산만함, 타이밍 지연' },
  { id: 2, name: 'The High Priestess', koreanName: '여사제', numeral: 'II', symbol: '☽', uprightKeywords: '직관, 내면의 지혜, 차분한 관조', reversedKeywords: '감정 억압, 비밀, 내면의 소리 외면' },
  { id: 3, name: 'The Empress', koreanName: '여황제', numeral: 'III', symbol: '♀', uprightKeywords: '풍요, 포용, 따뜻한 결실과 성장', reversedKeywords: '과보호, 정체기, 자기 돌봄 필요' },
  { id: 4, name: 'The Emperor', koreanName: '황제', numeral: 'IV', symbol: '♈', uprightKeywords: '질서, 리더십, 흔들리지 않는 기반', reversedKeywords: '과도한 통제, 완고함, 유연성 부족' },
  { id: 5, name: 'The Hierophant', koreanName: '교황', numeral: 'V', symbol: '♉', uprightKeywords: '신뢰, 조언자, 전통과 올바른 원칙', reversedKeywords: '틀에 갇힌 사고, 새로운 방식 모색' },
  { id: 6, name: 'The Lovers', koreanName: '연인', numeral: 'VI', symbol: '♊', uprightKeywords: '조화로운 인연, 진심 어린 선택, 끌림', reversedKeywords: '가치관 충돌, 우유부단함, 균형 회복 필요' },
  { id: 7, name: 'The Chariot', koreanName: '전차', numeral: 'VII', symbol: '♋', uprightKeywords: '강한 추진력, 돌파, 목표를 향한 전진', reversedKeywords: '방향성 상실, 조급함, 에너지 분산' },
  { id: 8, name: 'Strength', koreanName: '힘', numeral: 'VIII', symbol: '♌', uprightKeywords: '내면의 용기, 부드러운 인내, 자제력', reversedKeywords: '자기 의심, 감정적 피로, 여유 필요' },
  { id: 9, name: 'The Hermit', koreanName: '은둔자', numeral: 'IX', symbol: '♍', uprightKeywords: '성찰, 고독 속의 깨달음, 신중한 탐색', reversedKeywords: '고립감, 지나친 걱정, 세상과의 단절' },
  { id: 10, name: 'Wheel of Fortune', koreanName: '운명의 수레바퀴', numeral: 'X', symbol: '☸', uprightKeywords: '행운의 전환점, 순리, 뜻밖의 기회', reversedKeywords: '예상치 못한 변수, 흐름의 지연' },
  { id: 11, name: 'Justice', koreanName: '정의', numeral: 'XI', symbol: '♎', uprightKeywords: '공정한 판단, 균형, 원인에 따른 명확한 결과', reversedKeywords: '불균형, 객관성 상실, 결정 보류' },
  { id: 12, name: 'The Hanged Man', koreanName: '매달린 사람', numeral: 'XII', symbol: '♆', uprightKeywords: '관점의 전환, 기다림의 미학, 내려놓음', reversedKeywords: '불필요한 고집, 정체감, 시야 협소' },
  { id: 13, name: 'Death', koreanName: '죽음', numeral: 'XIII', symbol: '♏', uprightKeywords: '하나의 매듭과 새로운 재탄생, 변화 수용', reversedKeywords: '과거에 대한 미련, 변화에 대한 두려움' },
  { id: 14, name: 'Temperance', koreanName: '절제', numeral: 'XIV', symbol: '♐', uprightKeywords: '조율, 중용, 차분한 치유와 융합', reversedKeywords: '극단적 선택, 조급함, 리듬 불균형' },
  { id: 15, name: 'The Devil', koreanName: '악마', numeral: 'XV', symbol: '♑', uprightKeywords: '강렬한 몰입, 욕망의 자각, 현실적 집착', reversedKeywords: '구속에서의 해방, 습관 끊어내기' },
  { id: 16, name: 'The Tower', koreanName: '탑', numeral: 'XVI', symbol: '♂', uprightKeywords: '예기치 못한 깨달음, 고정관념의 해체', reversedKeywords: '변화 회피, 작은 흔들림을 통한 예방' },
  { id: 17, name: 'The Star', koreanName: '별', numeral: 'XVII', symbol: '♒', uprightKeywords: '희망, 영감, 맑은 치유와 밝은 전망', reversedKeywords: '일시적 낙담, 기대치 조절 필요' },
  { id: 18, name: 'The Moon', koreanName: '달', numeral: 'XVIII', symbol: '♓', uprightKeywords: '감수성, 무의식의 신호, 신비로운 직감', reversedKeywords: '안개가 걷힘, 오해 해소, 불안 진정' },
  { id: 19, name: 'The Sun', koreanName: '태양', numeral: 'XIX', symbol: '☉', uprightKeywords: '명확한 성공, 활력, 기쁨과 긍정적 에너지', reversedKeywords: '과열 주의, 소소한 지연, 휴식 필요' },
  { id: 20, name: 'Judgement', koreanName: '심판', numeral: 'XX', symbol: '♇', uprightKeywords: '중요한 결단, 부름에 대한 응답, 회복', reversedKeywords: '자기 비판, 결단 지연, 과거 회상' },
  { id: 21, name: 'The World', koreanName: '세계', numeral: 'XXI', symbol: '✦', uprightKeywords: '완성, 성취, 조화로운 통합과 다음 단계', reversedKeywords: '마무리 부족, 마지막 한 걸음 남음' },
];

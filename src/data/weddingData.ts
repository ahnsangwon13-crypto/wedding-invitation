export interface TransportItem {
  text: string;
  dotColor?: string;
  sub?: boolean;
}

export interface TransportBlock {
  category: string;
  items: TransportItem[];
}

export interface ContactPerson {
  role: string;
  name: string;
  phone: string;
}

export interface AccountInfo {
  role: string;
  name: string;
  bank: string;
  number: string;
}

export interface GuestBookEntry {
  id: string;
  writer: string;
  password: string;
  message: string;
  createdAt: string;
}

export interface RsvpSubmission {
  id: string;
  side: 'groom' | 'bride';
  attending: 'yes' | 'no';
  name: string;
  phone: string;
  guests: number;
  meal: 'yes' | 'no' | 'undecided';
  message: string;
  createdAt: string;
}

export interface InterviewItem {
  id: string;
  question: string;
  answer: string[];
}

export interface NoticeTabItem {
  id: string;
  tabLabel: string;
  title: string;
  lines: string[];
  highlight?: string;
}

export const WEDDING_DATA = {
  couple: {
    groom: {
      familyName: '안',
      givenName: '상원',
      fullName: '안상원',
      englishName: 'SANGWON',
      order: '아들',
      father: {
        name: '안명철',
        deceased: true,
      },
      mother: {
        name: '이영숙',
        deceased: false,
      },
      birth: '1991년 1월 13일',
      mbti: 'INFJ',
      job: '회사원',
      tagline: '든든하고 따뜻한 남편이 되겠습니다',
    },
    bride: {
      familyName: '김',
      givenName: '화영',
      fullName: '김화영',
      englishName: 'HWAYOUNG',
      order: '딸',
      father: {
        name: '김종욱',
        deceased: false,
      },
      mother: {
        name: '조희정',
        deceased: false,
      },
      birth: '1999년 11월 27일',
      mbti: 'ESTP',
      job: '디자이너',
      tagline: '밝고 다정한 아내가 되겠습니다',
    },
  },
  date: {
    iso: '2027-05-09T13:30:00+09:00',
    year: 2027,
    month: 5,
    day: 9,
    weekdayKo: '일요일',
    weekdayEn: 'SUNDAY',
    timeKo: '오후 1시 30분',
    time24: '13:30',
    timeEn: '1:30 PM',
    formattedDot: '2027. 05. 09',
    formattedFull: '2027년 5월 9일 일요일 오후 1시 30분',
  },
  intro: {
    engTitle: 'INVITATION',
    title: '소중한 분들을 초대합니다',
    poem: [
      '저절로 웃음이 났다.',
      '웃는 남자를 보고 여자도 웃었다.',
      '마음에 꽃이 피는 것 같았다.',
      '정말로 봄이었다.',
    ],
    poemCredit: '정현주 < 다시, 사랑 > 중에서',
    greeting: [
      '서로 다른 계절을 걸어온 두 사람이',
      '따스한 5월의 봄날, 평생을 함께할 약속을 합니다.',
      '귀한 발걸음으로 축복해 주시면',
      '더없는 기쁨으로 간직하겠습니다.',
    ],
  },
  middleBanner: {
    lines: [
      '우리의 새로운 시작을',
      '함께 축하해주세요.',
      '여러분의 사랑과 축복이',
      '큰 힘이 됩니다.',
    ],
  },
  contacts: {
    groomSide: [
      { role: '신랑', name: '안상원', phone: '010-3319-8482' },
      { role: '신랑 어머니', name: '이영숙', phone: '010-5387-8482' },
    ] as ContactPerson[],
    brideSide: [
      { role: '신부', name: '김화영', phone: '010-4156-8398' },
      { role: '신부 아버지', name: '김종욱', phone: '010-3741-5753' },
      { role: '신부 어머니', name: '조희정', phone: '010-8811-9881' },
    ] as ContactPerson[],
  },
  venue: {
    name: '분당 더 바실리움',
    engName: 'THE BASILIUM',
    roadAddress: '경기도 성남시 분당구 양현로 322',
    jibunAddress: '경기도 성남시 분당구 야탑동 344-1',
    tel: '031-788-7070',
    lat: 37.4133358,
    lng: 127.1231745,
    website: 'https://thebasilium.co.kr/Location',
    transport: [
      {
        category: '지하철',
        items: [
          {
            dotColor: '#DBA829',
            text: '수인분당선 야탑역 4번 출구 (도보 약 7분)',
          },
          {
            text: '야탑역 4번 출구 정면 홈플러스(CGV) 앞 좌회전 → 성남종합버스터미널 지나 200m → KT분당센터 뒤편',
            sub: true,
          },
        ],
      },
      {
        category: '셔틀버스',
        items: [
          {
            dotColor: '#8B735B',
            text: '야탑역 4번 출구 택시 승강장 앞 (15분 간격 운행)',
          },
        ],
      },
      {
        category: '버스',
        items: [
          { dotColor: '#2B5EA7', text: '강남역 5번 출구 : 1005, 9408' },
          { dotColor: '#2B5EA7', text: '서울역 : 9300' },
          { dotColor: '#2B5EA7', text: '잠실역 6·7번 출구 : 9403' },
          { dotColor: '#3B9F37', text: '안양(범계) : 3330' },
          {
            dotColor: '#3B9F37',
            text: '수원 : 4000, 2007 (모란역 하차 후 환승)',
          },
        ],
      },
      {
        category: '자가용',
        items: [
          { text: '경부고속도로 : 판교IC → 야탑역 방향' },
          { text: '분당수서간 고속도로 : 분당차병원 방향' },
          { text: '수도권제1순환고속도로 : 성남IC → 야탑역 방향' },
        ],
      },
      {
        category: '주차 안내',
        items: [
          {
            dotColor: '#8B735B',
            text: '본 건물 주차장 이용 (600대 수용 가능 · 2시간 무료)',
          },
        ],
      },
    ] as TransportBlock[],
  },
  accounts: {
    description:
      '참석이 어려우신 분들을 위해\n계좌번호를 기재하였습니다.\n너그러운 마음으로 양해 부탁드립니다.',
    groom: {
      groupTitle: '신랑측 계좌번호',
      list: [
        {
          role: '신랑',
          name: '안상원',
          bank: '신한은행',
          number: '110-354-496124',
        },
      ] as AccountInfo[],
    },
    bride: {
      groupTitle: '신부측 계좌번호',
      list: [
        {
          role: '신부',
          name: '김화영',
          bank: '신한은행',
          number: '110-480-048164',
        },
      ] as AccountInfo[],
    },
  },
  defaultPhotos: {
    cover: './photos/cover.svg',
    middle: './photos/middle.svg',
    ending: './photos/ending.svg',
    groomProfile: '',
    brideProfile: '',
    gallery: [
      { id: 'default-1', src: './photos/gallery-1.svg', caption: 'Spring Promise' },
      { id: 'default-2', src: './photos/gallery-2.svg', caption: 'Warm Afternoon' },
      { id: 'default-3', src: './photos/gallery-3.svg', caption: 'Together Always' },
      { id: 'default-4', src: './photos/gallery-4.svg', caption: 'Our May Day' },
      { id: 'default-5', src: './photos/gallery-5.svg', caption: 'Love & Laughter' },
      { id: 'default-6', src: './photos/gallery-6.svg', caption: 'Forever Begins' },
    ],
  },
  initialGuestBook: [
    {
      id: 'sample-1',
      writer: '친구 지민',
      password: '1234',
      message:
        '상원 오빠, 화영아 결혼 진심으로 축하해! 두 사람 웃는 모습이 너무 잘 어울려서 보기만 해도 행복해진다. 5월 9일에 꼭 보자!',
      createdAt: '2027.04.12',
    },
    {
      id: 'sample-2',
      writer: '민수',
      password: '1234',
      message:
        '드디어 결혼하는구나! 앞으로 함께 걸어갈 모든 날들이 늘 봄날처럼 따뜻하고 행복하길 응원할게 ❤️',
      createdAt: '2027.04.18',
    },
  ] as GuestBookEntry[],
  interview: {
    engTitle: 'INTERVIEW',
    title: '우리 두 사람의 이야기',
    description: '결혼을 앞두고 저희 두 사람의\n진솔한 이야기를 준비했습니다.',
    list: [
      {
        id: 'q1',
        question: 'Q1. 서로를 소개해 주세요',
        answer: [
          '신랑 안상원 (1991 · #INFJ · #회사원)',
          '차분하고 사려 깊은 마음으로 곁을 지켜주는 사람입니다. 말보다 행동으로 진심을 전할 줄 알고, 사소한 약속과 작은 취향까지 기억해 챙겨주는 든든한 편이에요.',
          '',
          '신부 김화영 (1999 · #ESTP · #디자이너)',
          '밝은 에너지와 섬세한 감각으로 일상에 생기를 더해주는 사람입니다. 솔직하고 유쾌한 웃음으로 주변을 환하게 밝히며, 함께하는 매 순간을 특별하게 만들어 줍니다.',
        ],
      },
      {
        id: 'q2',
        question: 'Q2. 두 분은 어떻게 가까워졌나요?',
        answer: [
          '처음 마주 앉았을 때는 차분한 상원과 밝고 활기찬 화영의 서로 다른 결이 오히려 신선하게 다가왔습니다.',
          '대화를 나눌수록 생각의 온도가 닮아 있다는 걸 느꼈고, 함께 웃는 시간이 쌓이면서 어느새 서로의 하루에서 가장 먼저 떠오르는 사람이 되었습니다.',
        ],
      },
      {
        id: 'q3',
        question: 'Q3. 결혼을 결심하게 된 계기는요?',
        answer: [
          '함께 보내는 시간이 길어질수록 편안함 속에 깊은 신뢰가 자리 잡았습니다.',
          '특별한 날보다 평범한 주말 오후를 나란히 보내는 순간이 가장 행복하다는 걸 깨달았고, 앞으로의 모든 계절을 같은 집, 같은 방향으로 걸어가기로 약속했습니다.',
        ],
      },
      {
        id: 'q4',
        question: 'Q4. 앞으로의 결혼 생활 다짐은요?',
        answer: [
          '서로의 다름을 존중하며 좋은 날은 두 배로 기뻐하고, 힘든 날은 가장 먼저 손을 잡아주는 부부가 되겠습니다.',
          '오랜 시간이 지나도 지금처럼 다정하게 눈을 맞추며, 따스한 5월의 봄날 같은 가정을 차곡차곡 가꾸어 나가겠습니다.',
        ],
      },
    ] as InterviewItem[],
  },
  notices: {
    engTitle: 'INFORMATION',
    title: '예식 안내사항',
    items: [
      {
        id: 'photobooth',
        tabLabel: '포토부스 안내',
        title: '포토부스 이용 안내',
        lines: [
          '예식 당일 로비에 포토부스가 마련될 예정입니다.',
          '귀한 발걸음해 주신 분들의 환한 미소와 따뜻한 축하의 마음을 사진으로 남겨주시면, 오래도록 소중히 간직하겠습니다.',
        ],
        highlight: '촬영하신 사진은 1장씩 간직하시고, 방명록 앨범에도 남겨주세요.',
      },
      {
        id: 'parking',
        tabLabel: '주차 · 셔틀 안내',
        title: '주차 및 셔틀버스 안내',
        lines: [
          '분당 더 바실리움 본 건물 주차장은 최대 600대 수용 가능하며, 하객분들께 2시간 무료 주차가 지원됩니다.',
          '대중교통 이용 시 수인분당선 야탑역 4번 출구 택시 승강장 앞에서 15분 간격으로 셔틀버스가 운행됩니다.',
        ],
        highlight: '본 건물 주차장 2시간 무료 · 야탑역 4번 출구 셔틀 15분 간격',
      },
    ] as NoticeTabItem[],
  },
  snapGuide: {
    points: [
      '설렘 가득한 신랑·신부의 모습',
      '두 사람의 빛나는 입장 & 행진',
      '가족, 친구들과 함께한 따뜻한 찰나',
    ],
    footer:
      '예식 당일, 여러분의 시선으로 담아주신 사진은\n저희에게 오래 남을 소중한 선물이 됩니다.',
  },
};

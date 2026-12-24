export const categories = [
  { id: 'time', name: '시간·날짜', intro: '근무시간부터 기념일까지, 시간과 날짜를 더하고 빼요.' },
  { id: 'pay', name: '급여·근로', intro: '시급부터 퇴직금까지, 일한 만큼 받을 돈을 미리 확인해요.' },
  { id: 'math', name: '일반 계산', intro: '할인, 정산, 평수처럼 자주 하는 셈을 바로 끝내요.' },
  { id: 'text', name: '텍스트', intro: '글자수를 세고 줄과 공백을 가지런히 다듬어요.' },
  { id: 'image', name: '이미지', intro: '사진을 서버로 보내지 않고 이 기기에서 바로 손봐요.' },
  { id: 'dev', name: '개발자', intro: 'JSON, 인코딩, 시각, 색상 값을 정확하게 바꿔요.' },
  { id: 'random', name: '추첨', intro: '사람이 끼어들지 않는 공정한 무작위로 뽑고 나눠요.' },
  { id: 'qr', name: 'QR 코드', intro: '링크와 와이파이, 짧은 글을 QR 이미지로 만들어요.' },
  { id: 'money', name: '금융', intro: '이자와 대출 상환액을 원 단위까지 미리 따져 봐요.' },
] as const;

export type CategoryId = (typeof categories)[number]['id'];

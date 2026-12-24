// 주소로 지도 앱 검색 링크 만들기
export const kakaoMapUrl = (q: string) =>
  `https://map.kakao.com/link/search/${encodeURIComponent(q)}`
export const naverMapUrl = (q: string) => `https://map.naver.com/p/search/${encodeURIComponent(q)}`

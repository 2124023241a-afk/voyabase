import type { Language } from "./types";

const COUNTRIES: Record<
  string,
  { en: string; zh: string; ja: string }
> = {
  TH: { en: "Thailand", zh: "泰国", ja: "タイ" },
  PT: { en: "Portugal", zh: "葡萄牙", ja: "ポルトガル" },
  JP: { en: "Japan", zh: "日本", ja: "日本" },
  US: { en: "United States", zh: "美国", ja: "アメリカ" },
  GB: { en: "United Kingdom", zh: "英国", ja: "イギリス" },
  DE: { en: "Germany", zh: "德国", ja: "ドイツ" },
  FR: { en: "France", zh: "法国", ja: "フランス" },
  ES: { en: "Spain", zh: "西班牙", ja: "スペイン" },
  IT: { en: "Italy", zh: "意大利", ja: "イタリア" },
  NL: { en: "Netherlands", zh: "荷兰", ja: "オランダ" },
  IE: { en: "Ireland", zh: "爱尔兰", ja: "アイルランド" },
  MX: { en: "Mexico", zh: "墨西哥", ja: "メキシコ" },
  CO: { en: "Colombia", zh: "哥伦比亚", ja: "コロンビア" },
  BR: { en: "Brazil", zh: "巴西", ja: "ブラジル" },
  TR: { en: "Türkiye", zh: "土耳其", ja: "トルコ" },
  AE: { en: "United Arab Emirates", zh: "阿联酋", ja: "アラブ首長国連邦" },
  SG: { en: "Singapore", zh: "新加坡", ja: "シンガポール" },
  MY: { en: "Malaysia", zh: "马来西亚", ja: "マレーシア" },
  ID: { en: "Indonesia", zh: "印度尼西亚", ja: "インドネシア" },
  VN: { en: "Vietnam", zh: "越南", ja: "ベトナム" },
  KH: { en: "Cambodia", zh: "柬埔寨", ja: "カンボジア" },
  KR: { en: "South Korea", zh: "韩国", ja: "韓国" },
  AU: { en: "Australia", zh: "澳大利亚", ja: "オーストラリア" },
  NZ: { en: "New Zealand", zh: "新西兰", ja: "ニュージーランド" },
  CA: { en: "Canada", zh: "加拿大", ja: "カナダ" },
  AR: { en: "Argentina", zh: "阿根廷", ja: "アルゼンチン" },
  HU: { en: "Hungary", zh: "匈牙利", ja: "ハンガリー" },
  GE: { en: "Georgia", zh: "格鲁吉亚", ja: "ジョージア" },
};

const REGIONS: Record<
  string,
  { en: string; zh: string; ja: string }
> = {
  Asia: { en: "Asia", zh: "亚洲", ja: "アジア" },
  Europe: { en: "Europe", zh: "欧洲", ja: "ヨーロッパ" },
  "North America": { en: "North America", zh: "北美洲", ja: "北米" },
  "South America": { en: "South America", zh: "南美洲", ja: "南米" },
  "Middle East": { en: "Middle East", zh: "中东", ja: "中東" },
  Africa: { en: "Africa", zh: "非洲", ja: "アフリカ" },
  Oceania: { en: "Oceania", zh: "大洋洲", ja: "オセアニア" },
};

const MONTHS: Record<string, { en: string; zh: string; ja: string }> = {
  Jan: { en: "Jan", zh: "1月", ja: "1月" },
  Feb: { en: "Feb", zh: "2月", ja: "2月" },
  Mar: { en: "Mar", zh: "3月", ja: "3月" },
  Apr: { en: "Apr", zh: "4月", ja: "4月" },
  May: { en: "May", zh: "5月", ja: "5月" },
  Jun: { en: "Jun", zh: "6月", ja: "6月" },
  Jul: { en: "Jul", zh: "7月", ja: "7月" },
  Aug: { en: "Aug", zh: "8月", ja: "8月" },
  Sep: { en: "Sep", zh: "9月", ja: "9月" },
  Oct: { en: "Oct", zh: "10月", ja: "10月" },
  Nov: { en: "Nov", zh: "11月", ja: "11月" },
  Dec: { en: "Dec", zh: "12月", ja: "12月" },
};

const CITIES: Record<
  string,
  { en: string; zh: string; ja: string }
> = {
  "Chiang Mai": { en: "Chiang Mai", zh: "清迈", ja: "チェンマイ" },
  Lisbon: { en: "Lisbon", zh: "里斯本", ja: "リスボン" },
  Tokyo: { en: "Tokyo", zh: "东京", ja: "東京" },
  Bangkok: { en: "Bangkok", zh: "曼谷", ja: "バンコク" },
  Canggu: { en: "Canggu", zh: "仓古", ja: "チャングー" },
  "Mexico City": { en: "Mexico City", zh: "墨西哥城", ja: "メキシコシティ" },
  Bogotá: { en: "Bogotá", zh: "波哥大", ja: "ボゴタ" },
  "George Town": { en: "George Town", zh: "乔治市", ja: "ジョージタウン" },
  Istanbul: { en: "Istanbul", zh: "伊斯坦布尔", ja: "イスタンブール" },
  Medellín: { en: "Medellín", zh: "麦德林", ja: "メデジン" },
  Ubud: { en: "Ubud", zh: "乌布", ja: "ウブド" },
  "Buenos Aires": {
    en: "Buenos Aires",
    zh: "布宜诺斯艾利斯",
    ja: "ブエノスアイレス",
  },
  Hanoi: { en: "Hanoi", zh: "河内", ja: "ハノイ" },
  Budapest: { en: "Budapest", zh: "布达佩斯", ja: "ブダペスト" },
  Tbilisi: { en: "Tbilisi", zh: "第比利斯", ja: "トビリシ" },
};

export function countryName(
  countryCode: string,
  language: Language,
): string {
  const country = COUNTRIES[countryCode.toUpperCase()];
  return country?.[language] ?? countryCode.toUpperCase();
}

export function regionLabel(region: string, language: Language): string {
  return REGIONS[region]?.[language] ?? region;
}

export function localizeSeason(season: string, language: Language): string {
  if (language === "en") return season;
  return season
    .split("/")
    .map((part) =>
      part
        .trim()
        .split("-")
        .map((month) => MONTHS[month.trim()]?.[language] ?? month.trim())
        .join("-"),
    )
    .join(" / ");
}

export function localizeCityName(
  city: string,
  language: Language,
): string {
  return CITIES[city]?.[language] ?? city;
}

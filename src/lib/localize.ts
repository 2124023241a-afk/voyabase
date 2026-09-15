import type { Language } from "./types";

export const COUNTRIES: Record<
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
  CZ: { en: "Czechia", zh: "捷克", ja: "チェコ" },
  EE: { en: "Estonia", zh: "爱沙尼亚", ja: "エストニア" },
  BG: { en: "Bulgaria", zh: "保加利亚", ja: "ブルガリア" },
  RS: { en: "Serbia", zh: "塞尔维亚", ja: "セルビア" },
  GR: { en: "Greece", zh: "希腊", ja: "ギリシャ" },
  TW: { en: "Taiwan", zh: "台湾", ja: "台湾" },
  PE: { en: "Peru", zh: "秘鲁", ja: "ペルー" },
  EC: { en: "Ecuador", zh: "厄瓜多尔", ja: "エクアドル" },
  CL: { en: "Chile", zh: "智利", ja: "チリ" },
  PA: { en: "Panama", zh: "巴拿马", ja: "パナマ" },
  CR: { en: "Costa Rica", zh: "哥斯达黎加", ja: "コスタリカ" },
  JO: { en: "Jordan", zh: "约旦", ja: "ヨルダン" },
  MA: { en: "Morocco", zh: "摩洛哥", ja: "モロッコ" },
  ZA: { en: "South Africa", zh: "南非", ja: "南アフリカ" },
  IN: { en: "India", zh: "印度", ja: "インド" },
  NP: { en: "Nepal", zh: "尼泊尔", ja: "ネパール" },
  RO: { en: "Romania", zh: "罗马尼亚", ja: "ルーマニア" },
  AL: { en: "Albania", zh: "阿尔巴尼亚", ja: "アルバニア" },
  ME: { en: "Montenegro", zh: "黑山", ja: "モンテネグロ" },
  MK: { en: "North Macedonia", zh: "北马其顿", ja: "北マケドニア" },
  BA: {
    en: "Bosnia and Herzegovina",
    zh: "波斯尼亚和黑塞哥维那",
    ja: "ボスニア・ヘルツェゴビナ",
  },
  MD: { en: "Moldova", zh: "摩尔多瓦", ja: "モルドバ" },
  AM: { en: "Armenia", zh: "亚美尼亚", ja: "アルメニア" },
  PH: { en: "Philippines", zh: "菲律宾", ja: "フィリピン" },
  HK: { en: "Hong Kong", zh: "香港", ja: "香港" },
  QA: { en: "Qatar", zh: "卡塔尔", ja: "カタール" },
  SA: { en: "Saudi Arabia", zh: "沙特阿拉伯", ja: "サウジアラビア" },
  LK: { en: "Sri Lanka", zh: "斯里兰卡", ja: "スリランカ" },
  KE: { en: "Kenya", zh: "肯尼亚", ja: "ケニア" },
  TZ: { en: "Tanzania", zh: "坦桑尼亚", ja: "タンザニア" },
  MU: { en: "Mauritius", zh: "毛里求斯", ja: "モーリシャス" },
  JM: { en: "Jamaica", zh: "牙买加", ja: "ジャマイカ" },
  FJ: { en: "Fiji", zh: "斐济", ja: "フィジー" },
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
  Berlin: { en: "Berlin", zh: "柏林", ja: "ベルリン" },
  Prague: { en: "Prague", zh: "布拉格", ja: "プラハ" },
  Barcelona: { en: "Barcelona", zh: "巴塞罗那", ja: "バルセロナ" },
  Valencia: { en: "Valencia", zh: "瓦伦西亚", ja: "バレンシア" },
  Porto: { en: "Porto", zh: "波尔图", ja: "ポルト" },
  Paris: { en: "Paris", zh: "巴黎", ja: "パリ" },
  Amsterdam: { en: "Amsterdam", zh: "阿姆斯特丹", ja: "アムステルダム" },
  Tallinn: { en: "Tallinn", zh: "塔林", ja: "タリン" },
  Sofia: { en: "Sofia", zh: "索非亚", ja: "ソフィア" },
  Belgrade: { en: "Belgrade", zh: "贝尔格莱德", ja: "ベオグラード" },
  Athens: { en: "Athens", zh: "雅典", ja: "アテネ" },
  "Ho Chi Minh City": {
    en: "Ho Chi Minh City",
    zh: "胡志明市",
    ja: "ホーチミン",
  },
  "Da Nang": { en: "Da Nang", zh: "岘港", ja: "ダナン" },
  "Kuala Lumpur": {
    en: "Kuala Lumpur",
    zh: "吉隆坡",
    ja: "クアラルンプール",
  },
  Taipei: { en: "Taipei", zh: "台北", ja: "台北" },
  Seoul: { en: "Seoul", zh: "首尔", ja: "ソウル" },
  "Phnom Penh": { en: "Phnom Penh", zh: "金边", ja: "プノンペン" },
  "Siem Reap": { en: "Siem Reap", zh: "暹粒", ja: "シェムリアップ" },
  Kathmandu: { en: "Kathmandu", zh: "加德满都", ja: "カトマンズ" },
  Panaji: { en: "Panaji", zh: "帕纳吉", ja: "パナジ" },
  Singapore: { en: "Singapore", zh: "新加坡", ja: "シンガポール" },
  Lima: { en: "Lima", zh: "利马", ja: "リマ" },
  Quito: { en: "Quito", zh: "基多", ja: "キト" },
  "São Paulo": { en: "São Paulo", zh: "圣保罗", ja: "サンパウロ" },
  "Rio de Janeiro": {
    en: "Rio de Janeiro",
    zh: "里约热内卢",
    ja: "リオデジャネイロ",
  },
  Santiago: { en: "Santiago", zh: "圣地亚哥", ja: "サンティアゴ" },
  "Panama City": { en: "Panama City", zh: "巴拿马城", ja: "パナマシティ" },
  "San José": { en: "San José", zh: "圣何塞", ja: "サンホセ" },
  Dubai: { en: "Dubai", zh: "迪拜", ja: "ドバイ" },
  Amman: { en: "Amman", zh: "安曼", ja: "アンマン" },
  Marrakesh: { en: "Marrakesh", zh: "马拉喀什", ja: "マラケシュ" },
  "Cape Town": { en: "Cape Town", zh: "开普敦", ja: "ケープタウン" },
  Montreal: { en: "Montreal", zh: "蒙特利尔", ja: "モントリオール" },
  Toronto: { en: "Toronto", zh: "多伦多", ja: "トロント" },
  Vancouver: { en: "Vancouver", zh: "温哥华", ja: "バンクーバー" },
  Austin: { en: "Austin", zh: "奥斯汀", ja: "オースティン" },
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

export function displayPlace(
  place: { city: string; country: string; countryCode: string },
  language: Language,
): string {
  const localizedCountry = countryName(place.countryCode, language);
  const country =
    localizedCountry !== place.countryCode.toUpperCase()
      ? localizedCountry
      : place.country;
  return `${localizeCityName(place.city, language)}, ${country}`;
}

import fs from "node:fs";

const guidesFile = "src/data/location-guides.json";
const metaFile = "src/data/city-meta.json";
const guides = JSON.parse(fs.readFileSync(guidesFile, "utf8"));
const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));

const existingTrends = {
  "Chiang Mai": "stable",
  Lisbon: "rising",
  Tokyo: "cooling",
  Bangkok: "stable",
  Canggu: "rising",
  "Mexico City": "rising",
  Bogotá: "stable",
  "George Town": "stable",
  Istanbul: "cooling",
  Medellín: "rising",
  Ubud: "stable",
  "Buenos Aires": "rising",
  Hanoi: "rising",
  Budapest: "stable",
  Tbilisi: "rising",
};

const stayLabels = {
  "1-2": { en: "1-2 months", zh: "1-2 个月", ja: "1〜2ヶ月" },
  "1-3": { en: "1-3 months", zh: "1-3 个月", ja: "1〜3ヶ月" },
  "2-4w": { en: "2-4 weeks", zh: "2-4 周", ja: "2〜4週間" },
};

function city(
  name,
  country,
  code,
  lat,
  lon,
  cost,
  net,
  safety,
  season,
  budget,
  tz,
  region,
  climate,
  trend,
  summaryEn,
  summaryZh,
  summaryJa,
  vibeEn,
  vibeZh,
  vibeJa,
  stayKey,
) {
  return {
    city: name,
    country,
    countryCode: code,
    summary: { en: summaryEn, zh: summaryZh, ja: summaryJa },
    topics: {},
    snapshot: {
      costIndex: cost,
      internetScore: net,
      bestSeason: season,
      monthlyBudgetUsd: budget,
      timezone: tz,
      vibe: { en: vibeEn, zh: vibeZh, ja: vibeJa },
      recommendedStay: stayLabels[stayKey],
    },
    meta: {
      city: name,
      latitude: lat,
      longitude: lon,
      safetyIndex: safety,
      region,
      climate,
      trend,
    },
  };
}

const additions = [
  city("Berlin", "Germany", "DE", 52.52, 13.405, 68, 90, 80, "May-Sep", 2200, "Europe/Berlin", "Europe", "continental", "cooling", "Berlin pairs creative energy with reliable infrastructure and a big remote-work scene.", "柏林融合创意活力与可靠基础设施，远程工作场景庞大。", "ベルリンはクリエイティブなエネルギーと安定したインフラ、大きなリモートワークシーンが魅力。", "Creative, historical and never boring.", "创意、历史感强，永远不会无聊。", "クリエイティブで歴史深く、退屈しない街。", "1-3"),
  city("Prague", "Czechia", "CZ", 50.0755, 14.4378, 55, 90, 78, "May-Sep", 1600, "Europe/Prague", "Europe", "continental", "stable", "Prague is a walkable, affordable European capital with excellent internet.", "布拉格步行友好、物价适中，网络出色。", "プラハは歩きやすく手頃な欧州の首都。回線も優秀。", "Fairytale architecture with modern comforts.", "童话建筑与现代便利并存。", "おとぎ話のような建築と現代的な快適さ。", "1-2"),
  city("Barcelona", "Spain", "ES", 41.3874, 2.1686, 70, 85, 62, "May-Oct", 2200, "Europe/Madrid", "Europe", "mediterranean", "rising", "Barcelona mixes beach life, design and one of Europe's strongest startup scenes.", "巴塞罗那融合海滩生活、设计与欧洲最强的创业生态之一。", "バルセロナはビーチ、デザイン、欧州有数のスタートアップ文化が融合。", "Sunny, social and full of creative energy.", "阳光、社交、创意充沛。", "陽気で社交的、クリエイティブなエネルギーに満ちている。", "1-2"),
  city("Valencia", "Spain", "ES", 39.4699, -0.3763, 58, 84, 70, "Apr-Oct", 1700, "Europe/Madrid", "Europe", "mediterranean", "rising", "Valencia is a cheaper, calmer alternative to Barcelona with strong food and sun.", "瓦伦西亚是巴塞罗那之外更便宜更安静的选择，美食与阳光俱佳。", "バレンシアはバルセロナより安く落ち着いており、食と太陽が魅力。", "Laid-back beach city with great food.", "悠闲的海滨城市，美食出众。", "落ち着いたビーチ都市。食も素晴らしい。", "1-2"),
  city("Porto", "Portugal", "PT", 41.1579, -8.6291, 50, 86, 76, "May-Sep", 1600, "Europe/Lisbon", "Europe", "mediterranean", "rising", "Porto offers riverside charm, low costs and a fast-growing nomad community.", "波尔图河畔风情迷人，成本低，游民社区快速成长。", "ポルトは川沿いの魅力、低コスト、成長するノマドコミュニティが魅力。", "Warm, historic and pleasantly affordable.", "温暖、历史悠久且价格友好。", "温かく歴史があり、手頃な価格が魅力。", "1-3"),
  city("Paris", "France", "FR", 48.8566, 2.3522, 82, 88, 55, "May-Sep", 3000, "Europe/Paris", "Europe", "temperate", "stable", "Paris is expensive but unmatched for culture, design and global networking.", "巴黎昂贵，但在文化、设计与全球人脉方面无可匹敌。", "パリは高いが、文化・デザイン・人脈では右に出るものがない。", "Elegant, dense and deeply inspiring.", "优雅、密集且极具启发性。", "エレガントで密度が高く、刺激に満ちている。", "1-2"),
  city("Amsterdam", "Netherlands", "NL", 52.3676, 4.9041, 78, 95, 72, "May-Sep", 2800, "Europe/Amsterdam", "Europe", "temperate", "stable", "Amsterdam has superb internet, cycling infrastructure and an international vibe.", "阿姆斯特丹网络一流、骑行便利、国际化氛围浓。", "アムステルダムは回線、自転車インフラ、国際的な雰囲気が最高。", "Orderly, green and wonderfully walkable.", "井然有序、绿意盎然，步行体验极佳。", "整然として緑が多く、歩くのに最適。", "1-2"),
  city("Tallinn", "Estonia", "EE", 59.437, 24.7536, 54, 92, 80, "Jun-Aug", 1700, "Europe/Tallinn", "Europe", "continental", "rising", "Tallinn is a digital society with e-residency, fast internet and low costs.", "塔林是数字社会，有电子居民、高速网络和低生活成本。", "タリンは電子居住、高速回線、低コストを備えたデジタル社会。", "Compact, tech-forward and quietly cool.", "紧凑、科技领先、低调酷炫。", "コンパクトでテック志向、静かにかっこいい。", "1-3"),
  city("Sofia", "Bulgaria", "BG", 42.6977, 23.3219, 40, 84, 66, "May-Sep", 1200, "Europe/Sofia", "Europe", "continental", "rising", "Sofia is one of Europe's cheapest capitals with solid internet and mountain views.", "索非亚是欧洲最便宜的首都之一，网络稳定，能望见山景。", "ソフィアは欧州最安クラスの首都。回線も安定し山も見える。", "Bargain-friendly with surprising culture.", "性价比极高，文化也出人意料。", "コスパ抜群、文化も驚きがある。", "1-3"),
  city("Belgrade", "Serbia", "RS", 44.7866, 20.4489, 42, 82, 58, "May-Sep", 1300, "Europe/Belgrade", "Europe", "continental", "rising", "Belgrade is lively, affordable and increasingly popular with remote workers.", "贝尔格莱德充满活力、物价低廉，越来越受远程工作者欢迎。", "ベオグラードは活気があり手頃で、リモートワーカーに人気上昇中。", "Energetic nightlife meets everyday affordability.", "热闹夜生活与日常低消费并存。", "活発なナイトライフと手頃な暮らし。", "1-2"),
  city("Athens", "Greece", "GR", 37.9838, 23.7275, 56, 82, 55, "Apr-Oct", 1700, "Europe/Athens", "Europe", "mediterranean", "stable", "Athens combines ancient history, modern cafes and very reasonable costs.", "雅典融合古老历史、现代咖啡馆与合理的物价。", "アテネは古代史、現代カフェ、手頃な物価が融合。", "Historic heart with a youthful pulse.", "历史之心，年轻脉动。", "歴史の中心に若々しい活気。", "1-2"),
  city("Ho Chi Minh City", "Vietnam", "VN", 10.8231, 106.6297, 36, 82, 52, "Dec-Apr", 1100, "Asia/Ho_Chi_Minh", "Asia", "tropical", "rising", "Saigon is chaotic, cheap and full of energy with a booming nomad scene.", "西贡混乱但便宜，活力十足，游民生态正在爆发。", "サイゴンは混沌としているが安く、ノマドシーンも急成長。", "Electric streets and incredible street food.", "活力街道与惊人街头美食。", "活気あふれる街と驚くべき屋台グルメ。", "1-3"),
  city("Da Nang", "Vietnam", "VN", 16.0544, 108.2022, 34, 80, 62, "Feb-Aug", 1000, "Asia/Ho_Chi_Minh", "Asia", "tropical", "rising", "Da Nang offers beach living at very low cost with fast-growing infrastructure.", "岘港海滩生活成本极低，基础设施快速成长。", "ダナンはビーチ暮らしを低コストで提供し、インフラも成長中。", "Relaxed beach town with modern amenities.", "悠闲海滨小镇，设施现代。", "リラックスしたビーチタウン、設備も現代風。", "1-3"),
  city("Kuala Lumpur", "Malaysia", "MY", 3.139, 101.6869, 44, 85, 62, "Jan-Mar", 1400, "Asia/Kuala_Lumpur", "Asia", "tropical", "stable", "Kuala Lumpur is modern, diverse and affordable with strong internet.", "吉隆坡现代、多元、物价适中，网络良好。", "クアラルンプールは現代的で多様、手頃で回線も良好。", "Skyline energy with warm hospitality.", "天际线能量与热情好客。", "スカイラインの活気と温かいおもてなし。", "1-3"),
  city("Taipei", "Taiwan", "TW", 25.033, 121.5654, 60, 90, 82, "Oct-Apr", 1800, "Asia/Taipei", "Asia", "humid-subtropical", "stable", "Taipei is safe, walkable and filled with excellent food and tech culture.", "台北安全、步行友好，美食与科技文化丰富。", "台北は安全で歩きやすく、食とテック文化が豊か。", "Safe, busy and endlessly snackable.", "安全、繁忙，美食无穷。", "安全で活気があり、グルメが尽きない。", "1-2"),
  city("Seoul", "South Korea", "KR", 37.5665, 126.978, 68, 95, 80, "Apr-Jun", 2200, "Asia/Seoul", "Asia", "continental", "cooling", "Seoul has world-class internet, transport and 24-hour energy.", "首尔拥有世界级网络、交通与全天候活力。", "ソウルは世界最高水準の回線・交通・24時間のエネルギー。", "Fast, futuristic and food-obsessed.", "快速、未来感、痴迷美食。", "速く未来的で、食への情熱がすごい。", "1-2"),
  city("Phnom Penh", "Cambodia", "KH", 11.5564, 104.9282, 36, 76, 52, "Nov-Mar", 1000, "Asia/Phnom_Penh", "Asia", "tropical", "stable", "Phnom Penh is inexpensive with a growing expat and nomad community.", "金边物价低，外籍与游民社区在成长。", "プノンペンは物価が安く、駐在員・ノマドコミュニティも成長中。", "Riverside calm with emerging energy.", "河畔宁静与新生的活力。", "川沿いの穏やかさと新たな活気。", "1-2"),
  city("Siem Reap", "Cambodia", "KH", 13.3671, 103.8448, 34, 72, 62, "Nov-Mar", 900, "Asia/Phnom_Penh", "Asia", "tropical", "stable", "Siem Reap is a small, affordable town near the temples of Angkor.", "暹粒靠近吴哥窟，小镇氛围，物价很低。", "シェムリアップはアンコール遺跡近くの小さく安い町。", "Temple-town tranquility at a bargain.", "寺庙小镇的宁静与超低消费。", "遺跡の街の静けさを格安で。", "1-2"),
  city("Kathmandu", "Nepal", "NP", 27.7172, 85.324, 32, 60, 58, "Oct-Apr", 900, "Asia/Kathmandu", "Asia", "subtropical-highland", "stable", "Kathmandu is a unique base for mountain culture and very low costs.", "加德满都是山地文化的独特基地，成本极低。", "カトマンズは山岳文化のユニークな拠点。コストも極めて低い。", "Spiritual, chaotic and unforgettable.", "灵性、混乱而难忘。", "精神的で混沌とし、忘れられない。", "1-2"),
  city("Panaji", "India", "IN", 15.4909, 73.8278, 36, 70, 58, "Nov-Mar", 1000, "Asia/Kolkata", "Asia", "tropical", "rising", "Panaji and Goa's beaches attract remote workers with low costs and sunshine.", "帕纳吉与果阿海滩以低成本和阳光吸引远程工作者。", "パナジとゴアのビーチは低コストと太陽でリモートワーカーを惹きつける。", "Beach ease with a creative crowd.", "海滩松弛与创意人群。", "ビーチの気楽さとクリエイティブな人々。", "1-3"),
  city("Singapore", "Singapore", "SG", 1.3521, 103.8198, 88, 96, 92, "Feb-Apr", 3200, "Asia/Singapore", "Asia", "tropical", "cooling", "Singapore is expensive but exceptionally clean, safe and connected.", "新加坡昂贵但极其干净、安全、互联。", "シンガポールは高いが、極めて清潔で安全、接続性も抜群。", "Ultra-modern order in the tropics.", "热带中的超现代秩序。", "熱帯にありながら超現代的で整然。", "1-2"),
  city("Lima", "Peru", "PE", -12.0464, -77.0428, 38, 76, 46, "Dec-Apr", 1100, "America/Lima", "South America", "mild-tropical", "stable", "Lima is a food capital with low costs and a growing creative scene.", "利马是美食之都，成本低，创意场景成长中。", "リマは美食の都。コストも低くクリエイティブなシーンが成長中。", "Food-first coastal metropolis.", "以美食为先的海岸都会。", "食を中心にした海岸の大都市。", "1-2"),
  city("Quito", "Ecuador", "EC", -0.1807, -78.4678, 36, 72, 52, "Jun-Sep", 1000, "America/Guayaquil", "South America", "subtropical-highland", "stable", "Quito offers highland climate, colonial charm and very low costs.", "基多气候高原、殖民风情，成本很低。", "キトは高地気候、植民地の魅力、低コストが魅力。", "High-altitude calm with colonial soul.", "高原的宁静与殖民灵魂。", "高地の穏やかさと植民地の魂。", "1-2"),
  city("São Paulo", "Brazil", "BR", -23.5505, -46.6333, 58, 82, 42, "Mar-May / Sep-Nov", 1700, "America/Sao_Paulo", "South America", "temperate", "rising", "São Paulo is Brazil's business and culture hub with strong coworking.", "圣保罗是巴西商业与文化中心，共享办公发达。", "サンパウロはブラジルのビジネス・文化の中心。コワーキングも充実。", "Endless options, enormous energy.", "选择无穷，能量巨大。", "選択肢が尽きず、エネルギーに満ちている。", "1-2"),
  city("Rio de Janeiro", "Brazil", "BR", -22.9068, -43.1729, 55, 72, 40, "May-Oct", 1600, "America/Sao_Paulo", "South America", "tropical", "stable", "Rio is spectacularly scenic but demands caution and a solid budget.", "里约风景绝佳，但需要谨慎和充足预算。", "リオは絶景だが注意としっかりした予算が必要。", "Beach life with unforgettable views.", "海滩生活与难忘景致。", "ビーチライフと忘れられない景色。", "1-2"),
  city("Santiago", "Chile", "CL", -33.4489, -70.6693, 50, 82, 58, "Oct-Mar", 1500, "America/Santiago", "South America", "mediterranean", "stable", "Santiago is modern and safe by regional standards with mountains nearby.", "圣地亚哥区域标准下现代安全，附近有山。", "サンティアゴは地域基準で現代的かつ安全。山も近い。", "Orderly capital with mountain access.", "秩序井然的首都，山景触手可及。", "整然とした首都、山も近い。", "1-2"),
  city("Panama City", "Panama", "PA", 8.9824, -79.5199, 50, 78, 54, "Dec-Apr", 1500, "America/Panama", "North America", "tropical", "rising", "Panama City is a regional hub with a digital nomad visa and warm weather.", "巴拿马城是区域枢纽，提供数字游民签证，气候温暖。", "パナマシティは地域のハブ。ノマドビザもあり気候も温暖。", "Skyline business meets tropical life.", "天际线商业与热带生活交汇。", "スカイラインのビジネスと熱帯の暮らし。", "1-2"),
  city("San José", "Costa Rica", "CR", 9.9281, -84.0907, 50, 70, 60, "Dec-Apr", 1500, "America/Costa_Rica", "North America", "tropical", "stable", "San José is a calm base for exploring Costa Rica with decent infrastructure.", "圣何塞是探索哥斯达黎加的宁静基地，基础设施尚可。", "サンホセはコスタリカ探索の穏やかな拠点。インフラも十分。", "Safe gateway to nature and beaches.", "通往自然与海滩的安全门户。", "自然とビーチへの安全な玄関口。", "1-2"),
  city("Dubai", "United Arab Emirates", "AE", 25.2048, 55.2708, 78, 95, 82, "Nov-Mar", 2800, "Asia/Dubai", "Middle East", "desert", "cooling", "Dubai is a luxury hub with superb internet, safety and tax-free income.", "迪拜是奢华枢纽，网络、安全出色，收入免税。", "ドバイは高級ハブ。回線・安全・非課税所得が魅力。", "Ambitious, polished and sun-drenched.", "雄心勃勃、光鲜亮丽、阳光充足。", "野心的で洗練され、太陽が降り注ぐ。", "1-2"),
  city("Amman", "Jordan", "JO", 31.9454, 35.9284, 46, 72, 62, "Mar-May / Sep-Nov", 1200, "Asia/Amman", "Middle East", "mild-tropical", "stable", "Amman is safe and affordable with easy access to regional history.", "安曼安全、物价适中，前往区域历史古迹方便。", "アンマンは安全で手頃、地域の歴史へもアクセスしやすい。", "Warm hospitality in a hilltop capital.", "山顶首都，热情好客。", "丘の上の首都、温かいおもてなし。", "1-2"),
  city("Marrakesh", "Morocco", "MA", 31.6295, -7.9811, 42, 68, 56, "Mar-May / Sep-Nov", 1200, "Africa/Casablanca", "Africa", "mild-tropical", "stable", "Marrakesh offers exotic culture and low costs near Europe.", "马拉喀什靠近欧洲，异域文化与低消费兼得。", "マラケシュは欧州に近く、異国情緒と低消費を両立。", "Colorful medina life and desert light.", "彩色麦地那生活与沙漠光线。", "色鮮やかなメディナと砂漠の光。", "1-2"),
  city("Cape Town", "South Africa", "ZA", -33.9249, 18.4241, 55, 78, 58, "Oct-Apr", 1800, "Africa/Johannesburg", "Africa", "mediterranean", "stable", "Cape Town combines mountain, ocean and creative energy at moderate cost.", "开普敦融合山、海与创意能量，成本适中。", "ケープタウンは山、海、クリエイティブなエネルギーを適度なコストで。", "Stunning nature with a creative pulse.", "惊人自然与创意脉动。", "素晴らしい自然とクリエイティブな鼓動。", "1-2"),
  city("Montreal", "Canada", "CA", 45.5019, -73.5674, 60, 92, 78, "May-Sep", 2200, "America/Toronto", "North America", "continental", "rising", "Montreal is a creative, affordable North American city with strong internet.", "蒙特利尔是北美有创意且物价适中的城市，网络稳定。", "モントリオールは創造的で手頃な北米の都市。回線も安定。", "European charm in North America.", "北美里的欧洲风情。", "北米にありながら欧州の魅力。", "1-3"),
  city("Toronto", "Canada", "CA", 43.6532, -79.3832, 72, 92, 74, "May-Sep", 2600, "America/Toronto", "North America", "continental", "stable", "Toronto is a global business city with dependable services and diversity.", "多伦多是全球商业城市，服务可靠、文化多元。", "トロントは世界的なビジネス都市。サービスも多様性も信頼できる。", "Multicultural, polished and busy.", "多元、精致而繁忙。", "多文化的で洗練され、忙しい。", "1-2"),
  city("Vancouver", "Canada", "CA", 49.2827, -123.1207, 74, 90, 76, "Jun-Sep", 2800, "America/Vancouver", "North America", "temperate", "stable", "Vancouver offers ocean and mountains but carries a high cost of living.", "温哥华拥有海与山，但生活成本高。", "バンクーバーは海と山を誇るが生活費は高い。", "Outdoor paradise in a city frame.", "城市框架里的户外天堂。", "都市でありながらアウトドアの楽園。", "1-2"),
  city("Austin", "United States", "US", 30.2672, -97.7431, 66, 92, 62, "Mar-May / Sep-Nov", 2600, "America/Chicago", "North America", "humid-subtropical", "cooling", "Austin is a tech hub with live music and a strong remote-work culture.", "奥斯汀是科技中心，现场音乐与远程文化浓厚。", "オースティンはテックハブ。ライブ音楽とリモート文化が盛ん。", "Weird, friendly and booming.", "古怪、友好、蒸蒸日上。", "ユニークで友好的、成長著しい。", "1-2"),
];

for (const item of additions) {
  const { meta: itemMeta, ...guide } = item;
  if (!guides.cities.some((c) => c.city === guide.city)) {
    guides.cities.push(guide);
  }
  const existing = meta.cities.find((c) => c.city === itemMeta.city);
  if (existing) {
    existing.trend = itemMeta.trend;
  } else {
    meta.cities.push(itemMeta);
  }
}

for (const cityMetaEntry of meta.cities) {
  if (!cityMetaEntry.trend) {
    cityMetaEntry.trend = existingTrends[cityMetaEntry.city] ?? "stable";
  }
}

guides.version = 3;
guides.updatedAt = "2026-08-08";
meta.version = 2;
meta.updatedAt = "2026-08-08";

fs.writeFileSync(guidesFile, JSON.stringify(guides, null, 2) + "\n");
fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2) + "\n");
console.log(`cities: ${guides.cities.length}, meta entries: ${meta.cities.length}`);

import fs from "node:fs";

const file = "src/data/location-guides.json";
const data = JSON.parse(fs.readFileSync(file, "utf8"));

const fixes = {
  "Chiang Mai": {
    city: "Chiang Mai",
    country: "Thailand",
    snapshot: {
      vibe: {
        zh: "节奏轻松的山区城市，数字游民社区成熟。",
        ja: "ゆったりした山間都市で、ノマドコミュニティも成熟。",
      },
      recommendedStay: { zh: "1-3 个月", ja: "1〜3ヶ月" },
    },
  },
  Lisbon: {
    city: "Lisbon",
    country: "Portugal",
    snapshot: {
      vibe: {
        zh: "阳光充足的大西洋首都，创业氛围浓厚。",
        ja: "日差し豊かな大西洋の首都。スタートアップが盛ん。",
      },
      recommendedStay: { zh: "1-2 个月", ja: "1〜2ヶ月" },
    },
  },
  Tokyo: {
    city: "Tokyo",
    country: "Japan",
    snapshot: {
      vibe: {
        zh: "效率极高的超大都市，基础设施世界一流。",
        ja: "効率性の高い大都市。インフラは世界最高水準。",
      },
      recommendedStay: { zh: "2-4 周", ja: "2〜4週間" },
    },
  },
  Bangkok: {
    city: "Bangkok",
    country: "Thailand",
    summary: {
      zh: "曼谷既有全天候的城市活力，也有东南亚最便利的生活配套。",
      ja: "バンコクは24時間の都市エネルギーと東南アジア随一の利便性を兼ね備えます。",
    },
    snapshot: {
      vibe: {
        zh: "活力十足的首都，交通便利，美食选择极多。",
        ja: "活気ある首都。交通が便利で食の選択肢も豊富。",
      },
      recommendedStay: { zh: "1-2 个月", ja: "1〜2ヶ月" },
    },
    topics: {
      accommodation: {
        zh: [
          "素坤逸 11-31 巷兼顾步行与夜生活，Ari 更适合长住。",
          "BTS/MRT 附近公寓月租约 15000-25000 泰铢。",
        ],
        ja: [
          "スクンビット11〜31は徒歩圏と夜の街を両立。アリーは長滞在向き。",
          "BTS/MRT近くのコンドは月1.5万〜2.5万バーツ。",
        ],
      },
      coworking: {
        zh: ["The Hive 和 Glowfish 社区氛围好，网络稳定。", "多数共享办公日票约 300-500 泰铢。"],
        ja: [
          "The HiveやGlowfishはコミュニティもWi-Fiも良好。",
          "コワーキングの日パスは300〜500バーツが相場。",
        ],
      },
      connectivity: {
        zh: ["True 和 AIS 的 5G 套餐很便宜，家庭光纤 30-100 Mbps。", "机场或 7-11 就能买到本地 SIM 卡。"],
        ja: [
          "TrueとAISの5Gは安価、家庭光回線は30〜100Mbps。",
          "SIMは空港やセブンイレブンで入手可能。",
        ],
      },
      transport: {
        zh: ["BTS 和 MRT 覆盖核心区，Grab/Bolt 做补充。", "高峰别打出租车，湄南河轮渡风景好又便宜。"],
        ja: [
          "BTSとMRTが中心部をカバー、Grab/Boltで補完。",
          "ラッシュ時のタクシーは避け、河船は景色も良く安い。",
        ],
      },
      food: {
        zh: ["街头美食一份约 50-150 泰铢，On Nut 夜市值得一试。", "EmQuartier 等商场能买到各国食材。"],
        ja: [
          "屋台は50〜150バーツ。オンヌットの夜市がおすすめ。",
          "EmQuartierなどで国際食材が揃います。",
        ],
      },
      healthSafety: {
        zh: ["Bumrungrad 等医院服务好，基础医疗也不贵。", "摩托出租车要谨慎，务必戴头盔。"],
        ja: [
          "ブムルンラードなど病院は質が高く基本診療は安価。",
          "バイクタクシーは控えめに、ヘルメット必須。",
        ],
      },
      moneyTips: {
        zh: ["泰国银行和 TrueMoney 等应用让无现金生活很轻松。", "舒适但不奢侈的日常预算约每天 800-1500 泰铢。"],
        ja: [
          "タイの銀行やTrueMoneyでキャッシュレス生活が簡単。",
          "快適な日常は1日800〜1,500バーツ程度。",
        ],
      },
    },
  },
  Canggu: {
    city: "Canggu",
    country: "Indonesia",
    summary: {
      zh: "Canggu 是巴厘岛西南海岸的冲浪与工作小镇，聚集着年轻全球人群。",
      ja: "チャングーはバリ南西海岸のサーフ＆ワークの街。世界中の若者が集まります。",
    },
    snapshot: {
      vibe: {
        zh: "以冲浪为主的沿海小镇，创意和社交氛围浓。",
        ja: "サーフィン中心の海岸沿いの街。クリエイティブで社交的。",
      },
      recommendedStay: { zh: "1-3 个月", ja: "1〜3ヶ月" },
    },
    topics: {
      accommodation: {
        zh: ["Berawa 和 Pererenan 的别墅适合长住，按月预订更划算。", "私人房间月预算约 800 万-1500 万印尼盾。"],
        ja: [
          "ベラワやペレレナンのヴィラは長期向き。月契約で割安。",
          "個室は月800万〜1500万ルピアが目安。",
        ],
      },
      coworking: {
        zh: ["Outpost 和 Dojo 有泳池和活跃社区。", "网络可用但不完美，直播工作建议带备用路由。"],
        ja: [
          "OutpostやDojoはプール付きでコミュニティも活発。",
          "Wi-Fiは使えるが完璧ではない。配信作業は予備ルーターを。",
        ],
      },
      connectivity: {
        zh: ["Telkomsel 和 XL 的 4G 信号不错，光纤取决于别墅。", "午餐高峰很多咖啡馆会限制 wifi。"],
        ja: [
          "Telkomsel/XLの4Gは良好。光回線はヴィラ次第。",
          "ランチ時はカフェのWi-Fi制限に注意。",
        ],
      },
      transport: {
        zh: ["摩托是主要出行方式，月租约 60 万-100 万印尼盾。", "网约车可用，但 Canggu 部分地区受限。"],
        ja: [
          "移動はバイクが基本。月60万〜100万ルピアでレンタル。",
          "配車アプリは使えるがチャングーでは制限あり。",
        ],
      },
      food: {
        zh: ["Warung 的杂饭和果昔碗约 3 万-6 万印尼盾。", "健康轻食店很多，但比本地摊贵。"],
        ja: [
          "ワルンのナシカンプルやスムージーは3万〜6万ルピア。",
          "ヘルシーカフェは多いが屋台より高め。",
        ],
      },
      healthSafety: {
        zh: ["保持保险有效，最近的较好医院在登巴萨。", "摩托安全最重要，湿滑路面避免夜骑。"],
        ja: [
          "保険は必ず有効に。良い病院はデンパサールに。",
          "バイク事故が最多。濡れた道の夜間走行は避ける。",
        ],
      },
      moneyTips: {
        zh: ["在 BCA 或 Mandiri ATM 取现，备好小面额印尼盾。", "Canggu 比巴厘其他地方贵，设好日预算。"],
        ja: [
          "BCAやMandiriのATMで現金を。小額紙幣も準備。",
          "チャングーはバリの他地域より高め。日割予算を。",
        ],
      },
    },
  },
  "Mexico City": {
    city: "Mexico City",
    country: "Mexico",
    summary: {
      en: "Mexico City mixes colonial architecture, world-class food and a growing remote-work scene.",
      zh: "墨西哥城融合殖民建筑、世界级美食和快速成长的远程工作场景。",
      ja: "メキシコシティは植民地建築、美食、成長するリモートワーク文化が融合。",
    },
    snapshot: {
      vibe: {
        zh: "充满活力与艺术气息的首都，游民社群快速壮大。",
        ja: "アート溢れる首都。ノマドコミュニティが急成長中。",
      },
      recommendedStay: { zh: "1-3 个月", ja: "1〜3ヶ月" },
    },
    topics: {
      accommodation: {
        en: [
          "Roma and Condesa are walkable, safe and full of cafes; Juárez is slightly cheaper.",
          "Airbnb monthly discounts beat hotels for stays over 30 days.",
        ],
        zh: ["Roma 和 Condesa 步行友好、安全且咖啡馆密集，Juárez 更便宜。", "住超 30 天用 Airbnb 月租折扣更划算。"],
        ja: [
          "ローマやコンデサは歩きやすく安全でカフェが多い。フアレスはやや安め。",
          "30日以上の滞在はAirbnbの月額割引が有利。",
        ],
      },
      coworking: {
        zh: ["Terminal 1 和 WeWork Condesa 网络稳定、活动多。", "日票约 150-350 墨西哥比索。"],
        ja: ["Terminal 1やWeWork CondesaはWi-Fiもイベントも良好。", "日パスは150〜350MXN。"],
      },
      connectivity: {
        zh: ["Telcel 预付流量便宜，城区覆盖好。", "咖啡馆网络普遍快，公寓常见光纤。"],
        ja: [
          "Telcelのプリペイドは安く市内の回線も良好。",
          "カフェのWi-Fiは速く、アパートは光が一般的。",
        ],
      },
      transport: {
        zh: ["地铁 5 比索覆盖全城，Uber 便宜且夜间更安全。", "高峰通勤时间可能翻倍，开会要留余量。"],
        ja: [
          "地下鉄は5MXNで市内全域。夜はUberが安全で安い。",
          "ラッシュ時は移動時間が2倍になることも。",
        ],
      },
      food: {
        zh: ["Taco al pastor 约 15-25 比索，市场午餐性价比最高。", "Condesa 和 Roma 有很好的精品咖啡和素食选择。"],
        ja: [
          "タコスは15〜25MXN、市場ランチが最もコスパ良好。",
          "コンデサとローマはスペシャルティコーヒーも充実。",
        ],
      },
      healthSafety: {
        zh: ["严重问题去私立医院，旅行保险必须。", "待在照明好的街区，夜间用网约车。"],
        ja: [
          "重大な症状は私立病院へ。旅行保険は必須。",
          "明るい地区を選び、夜は配車アプリを。",
        ],
      },
      moneyTips: {
        zh: ["墨西哥很依赖现金，市场要用小面额。", "在 BBVA 或 Santander ATM 取现，用免手续费卡。"],
        ja: [
          "現金社会なので小額紙幣を用意。",
          "BBVAやSantanderのATMで、手数料無料カードを。",
        ],
      },
    },
  },
  "Bogotá": {
    city: "Bogotá",
    country: "Colombia",
    summary: {
      en: "Bogotá is a high-altitude capital with strong coffee culture and low costs for remote workers.",
      zh: "波哥大是高原首都，咖啡文化浓厚，远程工作者生活成本低。",
      ja: "ボゴタは高地の首都。コーヒー文化が濃く、生活費も安め。",
    },
    snapshot: {
      vibe: {
        zh: "充满活力的安第斯首都，创意场景快速成长。",
        ja: "活気あるアンデスの首都。クリエイティブなシーンが成長中。",
      },
      recommendedStay: { zh: "1-3 个月", ja: "1〜3ヶ月" },
    },
    topics: {
      accommodation: {
        en: [
          "Chapinero and Parque 93 are popular nomad bases; Usaquén is quieter.",
          "Monthly apartments run 2.5-5 million COP including utilities.",
        ],
        zh: ["Chapinero 和 Parque 93 是热门游民基地，Usaquén 更安静。", "月租公寓约 250 万-500 万哥伦比亚比索，含水电。"],
        ja: [
          "ChapineroやParque 93が人気、Usaquénは静か。",
          "月極アパートは光熱費込み250万〜500万COP。",
        ],
      },
      coworking: {
        en: [
          "WeWork Chapinero and Selina have good community energy.",
          "Day passes start around 30,000 COP.",
        ],
        zh: ["WeWork Chapinero 和 Selina 社区氛围好。", "日票约 3 万哥伦比亚比索起。"],
        ja: ["WeWork ChapineroやSelinaはコミュニティが活発。", "日パスは3万COP前後。"],
      },
      connectivity: {
        en: [
          "Claro and Tigo 4G are solid; fiber is available in most new buildings.",
          "Power outages are rare but surges happen, so use a quality power strip.",
        ],
        zh: ["Claro 和 Tigo 的 4G 不错，多数新建筑有光纤。", "停电少见但电压波动存在，用质量好的排插。"],
        ja: [
          "Claro/Tigoの4Gは良好。新築は光回線が一般的。",
          "停電は少ないが電圧変動があるため高品質な電源タップを。",
        ],
      },
      transport: {
        en: [
          "TransMilenio is cheap but crowded; Uber/Cabify are convenient and affordable.",
          "The city is hilly, so factor elevation into walking plans.",
        ],
        zh: ["TransMilenio 便宜但拥挤，Uber/Cabify 方便实惠。", "城市多坡，步行计划要算上高度差。"],
        ja: [
          "TransMilenioは安いが混雑。Uber/Cabifyが便利。",
          "坂道が多い街なので徒歩計画は標高差に注意。",
        ],
      },
      food: {
        en: [
          "Ajiaco, bandeja paisa and empanadas are local staples; set lunch menus are 10-20k COP.",
          "Specialty coffee shops are excellent and affordable.",
        ],
        zh: ["Ajiaco、bandeja paisa 和 empanada 是本地代表菜，套餐午餐约 1-2 万比索。", "精品咖啡店品质好又便宜。"],
        ja: [
          "アヒアコやバンデハ・パイサ、エンパナーダが定番。定食は1〜2万COP。",
          "スペシャルティコーヒーが安くて美味しい。",
        ],
      },
      healthSafety: {
        en: [
          "Use reputable clinics for care; carry photocopies of your passport.",
          "Keep phones out of sight in crowded transport and stick to safe zones at night.",
        ],
        zh: ["就医选正规诊所，随身带护照复印件。", "拥挤交通里收好手机，夜间留在安全区域。"],
        ja: [
          "医療は信頼できるクリニックへ。パスポートのコピーを携帯。",
          "混雑時はスマホをしまい、夜は安全な地域で。",
        ],
      },
      moneyTips: {
        en: [
          "Many places prefer cash; carry 20k-50k COP notes.",
          "Use Davivienda or Bancolombia ATMs and check the exchange rate first.",
        ],
        zh: ["很多地方偏好现金，备好 2 万-5 万比索面额。", "用 Davivienda 或 Bancolombia ATM，先看汇率。"],
        ja: [
          "現金が便利な場所が多い。2万〜5万COP紙幣を用意。",
          "Davivienda/BancolombiaのATMで、レートは事前確認。",
        ],
      },
    },
  },
  "George Town": {
    city: "George Town",
    country: "Malaysia",
    summary: {
      zh: "乔治市是世界遗产美食之城，节奏轻松，性价比极高。",
      ja: "ジョージタウンは世界遺産の美食都市。のんびりとしたペースでコスパ抜群。",
    },
    snapshot: {
      vibe: {
        zh: "历史底蕴与美食优先的城市，创意场景悠闲。",
        ja: "歴史と食の街。クリエイティブな雰囲気がゆったり。",
      },
      recommendedStay: { zh: "1-2 个月", ja: "1〜2ヶ月" },
    },
    topics: {
      accommodation: {
        zh: ["乔治市的娘惹老宅很有特色，Tanjung Bungah 适合长住看海。", "月租公寓约 1500-2800 马币。"],
        ja: [
          "ジョージタウンのショップハウスは趣深い。ビーチ派はタンジュンブンガー。",
          "月極コンドは1,500〜2,800リンギット。",
        ],
      },
      coworking: {
        zh: ["CAT Penang 和周边咖啡馆基本够用，网络稳定。", "槟城远程工作者社区在成长，定期有聚会。"],
        ja: [
          "CAT Penangや周辺カフェで十分。ネットも安定。",
          "ペナンはリモートワーカーコミュニティが成長中。",
        ],
      },
      connectivity: {
        zh: ["Maxis 和 Celcom 的 5G 可靠，公寓普遍有光纤。", "机场买预付 SIM 约 30-50 马币。"],
        ja: [
          "Maxis/Celcomの5Gは安定。コンドは光が一般的。",
          "空港でプリペイドSIMを30〜50リンギットで。",
        ],
      },
      transport: {
        zh: ["乔治市步行友好，远途用 Grab 很便宜。", "槟城快速公交便宜，但夜间班次少。"],
        ja: [
          "ジョージタウンは徒歩圏。遠出はGrabが安い。",
          "Rapid Penangバスは安いが夜は本数が少ない。",
        ],
      },
      food: {
        zh: ["小贩中心一份炒粿条或叻沙约 5-12 马币。", "晚上去新巷和 Gurney Drive 吃街头美食。"],
        ja: [
          "ホーカーセンターの炒め麺やラクサは5〜12リンギット。",
          "夜はNew LaneやGurney Driveの屋台へ。",
        ],
      },
      healthSafety: {
        zh: ["私立诊所不贵，Gleneagles Penang 能覆盖多数需求。", "自备水壶，自来水需要过滤。"],
        ja: [
          "私立クリニックは安価。Gleneagles Penangが便利。",
          "水道水はフィルター必須。マイボトルを持参。",
        ],
      },
      moneyTips: {
        zh: ["马来西亚很少用现金，Touch 'n Go 等电子钱包普及。", "舒适生活日预算约 80-140 马币。"],
        ja: [
          "現金よりTouch 'n Goなどの電子決済が主流。",
          "快適な生活は1日80〜140リンギット。",
        ],
      },
    },
  },
  Istanbul: {
    city: "Istanbul",
    country: "Türkiye",
    summary: {
      en: "Istanbul straddles two continents with rich history, fast internet and an affordable cost of living.",
      zh: "伊斯坦布尔横跨两大洲，历史厚重、网速快、生活成本友好。",
      ja: "イスタンブールは二大陸にまたがる歴史都市。ネットも速く物価も手頃。",
    },
    snapshot: {
      vibe: {
        zh: "横跨两大洲的都会，历史深厚，网速快。",
        ja: "二大陸にまたがる大都市。歴史深く、回線も高速。",
      },
      recommendedStay: { zh: "1-2 个月", ja: "1〜2ヶ月" },
    },
    topics: {
      accommodation: {
        en: [
          "Kadıköy and Beşiktaş are nomad favorites on the Asian and European sides.",
          "Monthly apartments run 25,000-50,000 TRY depending on area.",
        ],
        zh: ["卡德柯伊和贝西克塔斯是亚欧两岸的游民最爱。", "月租公寓约 2.5 万-5 万土耳其里拉，视区域而定。"],
        ja: [
          "アジア側のカドキョイ、欧州側のベシクタシュが人気。",
          "月極は地域により2.5万〜5万TRY。",
        ],
      },
      coworking: {
        zh: ["Kolektif House 和 Impact Hub 网速快、活动多。", "咖啡馆很多，但不少晚上 10 点就关门。"],
        ja: [
          "Kolektif HouseやImpact Hubは高速回線とイベント充実。",
          "カフェは多いが22時頃閉店が多い。",
        ],
      },
      connectivity: {
        zh: ["伊斯坦布尔光纤和 5G 覆盖很好。", "20-30GB 的预付 SIM 约 300-500 里拉。"],
        ja: [
          "イスタンブールは光回線と5Gが非常に充実。",
          "20〜30GBのプリペイドSIMは300〜500TRY。",
        ],
      },
      transport: {
        zh: ["地铁和轮渡连接全城，用 Istanbulkart 交通卡。", "交通拥堵，高峰避开出租车。"],
        ja: [
          "地下鉄とフェリーが充実。Istanbulkartが便利。",
          "渋滞がひどいのでラッシュ時のタクシーは避けて。",
        ],
      },
      food: {
        en: [
          "Meze, kebabs and balık ekmek are everywhere; a good meal runs 150-350 TRY.",
          "Balat and Kadıköy markets are great for cheap local food.",
        ],
        zh: ["Meze、烤肉和鱼汉堡随处可见，一顿像样的饭约 150-350 里拉。", "Balat 和卡德柯伊市场是便宜本地美食的好去处。"],
        ja: [
          "メゼやケバブ、魚サンドが定番。食事は150〜350TRY。",
          "Balatやカドキョイの市場が安くて美味しい。",
        ],
      },
      healthSafety: {
        zh: ["私立医院质量高且不贵，仍建议买保险。", "小心出租车司机，用 App 或先谈好价格。"],
        ja: [
          "私立病院は質が高く安価。保険は推奨。",
          "タクシーはアプリ利用か事前交渉を。",
        ],
      },
      moneyTips: {
        zh: ["通胀高，大部分钱放在美元/欧元，按需兑换。", "用免手续费卡在银行 ATM 取现，市场备小额里拉。"],
        ja: [
          "インフレが高いため米ドル/ユーロで保有し必要な分だけ両替。",
          "手数料無料カードでATMから。市場用小額リラを。",
        ],
      },
    },
  },
};

for (const city of data.cities) {
  if (city.city === "Bogot?") {
    city.city = "Bogotá";
  }
  const fix = fixes[city.city];
  if (!fix) continue;

  if (fix.city) city.city = fix.city;
  if (fix.country) city.country = fix.country;

  if (fix.summary) {
    for (const lang of ["en", "zh", "ja"]) {
      if (fix.summary[lang]) city.summary[lang] = fix.summary[lang];
    }
  }

  if (fix.snapshot && city.snapshot) {
    for (const lang of ["zh", "ja"]) {
      if (fix.snapshot.vibe?.[lang]) {
        city.snapshot.vibe[lang] = fix.snapshot.vibe[lang];
      }
      if (fix.snapshot.recommendedStay?.[lang]) {
        city.snapshot.recommendedStay[lang] =
          fix.snapshot.recommendedStay[lang];
      }
    }
  }

  if (fix.topics) {
    for (const [topic, langs] of Object.entries(fix.topics)) {
      if (!city.topics[topic]) continue;
      for (const lang of ["en", "zh", "ja"]) {
        if (langs[lang]) {
          city.topics[topic][lang] = langs[lang];
        }
      }
    }
  }
}

fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");

let remaining = 0;
for (const city of data.cities) {
  const text = JSON.stringify(city);
  remaining += (text.match(/\?/g) ?? []).length;
}
console.log(`fixed; remaining literal '?' in city data: ${remaining}`);

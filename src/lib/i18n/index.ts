import { en } from "./en";
import { ja } from "./ja";
import { zh } from "./zh";
import type { Language, StayStatus, VisaType } from "../types";

export type UiText = { [Key in keyof typeof zh]: string };

export function messages(language: Language): UiText {
  if (language === "ja") return ja;
  return language === "zh" ? zh : en;
}

export function visaTypeLabel(language: Language, type: VisaType): string {
  const labels: Record<VisaType, string> = {
    "visa-free":
      language === "zh"
        ? "免签"
        : language === "ja"
          ? "ビザ不要"
          : "Visa-free",
    tourist:
      language === "zh"
        ? "旅游签"
        : language === "ja"
          ? "観光ビザ"
          : "Tourist",
    "digital-nomad":
      language === "zh"
        ? "数字游民签"
        : language === "ja"
          ? "デジタルノマドビザ"
          : "Digital nomad",
    work:
      language === "zh"
        ? "工作签"
        : language === "ja"
          ? "就労ビザ"
          : "Work",
    "e-visa":
      language === "zh"
        ? "电子签"
        : language === "ja"
          ? "電子ビザ"
          : "E-visa",
    other:
      language === "zh"
        ? "其他"
        : language === "ja"
          ? "その他"
          : "Other",
  };
  return labels[type];
}

export function statusLabel(language: Language, status: StayStatus): string {
  const labels: Record<StayStatus, string> = {
    active:
      language === "zh"
        ? "进行中"
        : language === "ja"
          ? "進行中"
          : "Active",
    upcoming:
      language === "zh"
        ? "未开始"
        : language === "ja"
          ? "予定"
          : "Upcoming",
    ended:
      language === "zh"
        ? "已结束"
        : language === "ja"
          ? "終了"
          : "Ended",
  };
  return labels[status];
}

export function categoryLabel(language: Language, category: string): string {
  const labels: Record<string, string> = {
    Accommodation:
      language === "zh"
        ? "住宿"
        : language === "ja"
          ? "宿泊"
          : "Accommodation",
    Food: language === "zh" ? "餐饮" : language === "ja" ? "食事" : "Food",
    Transport:
      language === "zh" ? "交通" : language === "ja" ? "交通" : "Transport",
    Flights:
      language === "zh" ? "机票" : language === "ja" ? "航空券" : "Flights",
    Coworking:
      language === "zh"
        ? "共享办公"
        : language === "ja"
          ? "コワーキング"
          : "Coworking",
    Insurance:
      language === "zh" ? "保险" : language === "ja" ? "保険" : "Insurance",
    Income:
      language === "zh" ? "收入" : language === "ja" ? "収入" : "Income",
    Other:
      language === "zh" ? "其他" : language === "ja" ? "その他" : "Other",
    Freelance:
      language === "zh"
        ? "自由职业"
        : language === "ja"
          ? "フリーランス"
          : "Freelance",
  };
  return labels[category] ?? category;
}

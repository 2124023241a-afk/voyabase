export interface Partner {
  id: string;
  name: string;
  url: string;
  taglineKey: "partnerWise" | "partnerSafetyWing" | "partnerNomadList" | "partnerFlatio";
  categoryKey:
    | "partnerCategoryMoney"
    | "partnerCategoryInsurance"
    | "partnerCategoryResearch"
    | "partnerCategoryHousing";
}

export const PARTNERS: Partner[] = [
  {
    id: "wise",
    name: "Wise",
    url: "https://wise.com/?utm_source=nomad-os",
    taglineKey: "partnerWise",
    categoryKey: "partnerCategoryMoney",
  },
  {
    id: "safetywing",
    name: "SafetyWing",
    url: "https://safetywing.com/nomad-insurance?utm_source=nomad-os",
    taglineKey: "partnerSafetyWing",
    categoryKey: "partnerCategoryInsurance",
  },
  {
    id: "nomadlist",
    name: "Nomad List",
    url: "https://nomadlist.com/?utm_source=nomad-os",
    taglineKey: "partnerNomadList",
    categoryKey: "partnerCategoryResearch",
  },
  {
    id: "flatio",
    name: "Flatio",
    url: "https://www.flatio.com/?utm_source=nomad-os",
    taglineKey: "partnerFlatio",
    categoryKey: "partnerCategoryHousing",
  },
];

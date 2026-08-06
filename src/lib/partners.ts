export interface Partner {
  id: string;
  name: string;
  url: string;
  taglineKey: "partnerWise" | "partnerSafetyWing" | "partnerNomadList" | "partnerFlatio";
}

export const PARTNERS: Partner[] = [
  {
    id: "wise",
    name: "Wise",
    url: "https://wise.com/?utm_source=nomad-os",
    taglineKey: "partnerWise",
  },
  {
    id: "safetywing",
    name: "SafetyWing",
    url: "https://safetywing.com/nomad-insurance?utm_source=nomad-os",
    taglineKey: "partnerSafetyWing",
  },
  {
    id: "nomadlist",
    name: "Nomad List",
    url: "https://nomadlist.com/?utm_source=nomad-os",
    taglineKey: "partnerNomadList",
  },
  {
    id: "flatio",
    name: "Flatio",
    url: "https://www.flatio.com/?utm_source=nomad-os",
    taglineKey: "partnerFlatio",
  },
];

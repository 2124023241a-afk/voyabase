import { nextTaxDeadline } from "./regional";
import { todayInTimezone } from "./stay-utils";
import { teamAvailability } from "./team";
import { calculateVisaDaysLeft } from "./visa";
import type {
  Region,
  SharedField,
  Stay,
  TeamMember,
  VisaType,
} from "./types";

export interface MemberSnapshotStay {
  city: string;
  country: string;
  countryCode: string;
  startDate: string;
  endDate: string;
  visaType: VisaType;
  visaDaysLeft?: number;
}

export interface MemberSnapshot {
  timezone?: string;
  region?: Region;
  workingDays?: number[];
  workingHoursStart?: string;
  workingHoursEnd?: string;
  stays?: MemberSnapshotStay[];
  nextTaxDeadline?: string | null;
  availability?: "available" | "unavailable";
}

export interface MemberSnapshotContext {
  member: TeamMember;
  stays?: Stay[];
  region?: Region;
  timezone?: string;
  today?: string;
  now?: Date;
}

const ALL_SHARED_FIELDS: SharedField[] = [
  "timezone",
  "region",
  "stays",
  "visa",
  "tax",
  "availability",
];

function sanitizeStay(
  stay: Stay,
  includeVisa: boolean,
  today: string,
): MemberSnapshotStay {
  return {
    city: stay.city,
    country: stay.country,
    countryCode: stay.countryCode,
    startDate: stay.startDate,
    endDate: stay.endDate,
    visaType: stay.visaType,
    ...(includeVisa
      ? {
          visaDaysLeft:
            calculateVisaDaysLeft(stay, today) ??
            Math.max(0, stay.visaDaysLeft),
        }
      : {}),
  };
}

export function buildMemberSnapshot({
  member,
  stays = [],
  region,
  timezone,
  today,
  now = new Date(),
}: MemberSnapshotContext): MemberSnapshot {
  const consent = member.consent?.sharedFields ?? ALL_SHARED_FIELDS;
  const has = (field: SharedField) => consent.includes(field);
  const snapshot: MemberSnapshot = {};
  const effectiveTimezone = timezone ?? member.timezone;
  const effectiveRegion = region ?? member.region;
  const effectiveToday = today ?? todayInTimezone(effectiveTimezone, now);

  if (has("timezone") || has("availability")) {
    snapshot.timezone = effectiveTimezone;
    snapshot.workingDays = member.workingDays;
    snapshot.workingHoursStart = member.workingHoursStart;
    snapshot.workingHoursEnd = member.workingHoursEnd;
  }
  if (has("region")) {
    snapshot.region = effectiveRegion;
  }
  if (has("stays")) {
    snapshot.stays = stays.map((stay) =>
      sanitizeStay(stay, has("visa"), effectiveToday),
    );
  }
  if (has("tax")) {
    snapshot.nextTaxDeadline =
      nextTaxDeadline(effectiveRegion, effectiveToday)?.date ?? null;
  }
  if (has("availability")) {
    const availability = teamAvailability(member, now);
    snapshot.availability = availability.available
      ? "available"
      : "unavailable";
  }

  return snapshot;
}

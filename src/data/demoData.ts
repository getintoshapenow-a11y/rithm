import type {
  CheckInEntry,
  CheckInSlot,
  DailyLog,
  MoodTone,
  PartnerLifeStage,
  PartnerResponseTag,
  PhysicalCue,
  RelationshipMilestone,
} from '../types/cycle';
import {
  addDays,
  buildAggregatedDayLog,
  toLocalDateString,
} from '../utils/cycleEngine';

interface DemoSlotSeed {
  moods: MoodTone[];
  cues?: PhysicalCue[];
  partnerResponses?: PartnerResponseTag[];
  note?: string;
}

interface DemoDaySeed {
  offset: number;
  periodStatus: DailyLog['periodStatus'];
  slots: Partial<Record<CheckInSlot, DemoSlotSeed>>;
}

function makeIsoForOffsetAndSlot(
  referenceDate: string,
  offset: number,
  slot: CheckInSlot
): string {
  const dateStr = addDays(referenceDate, offset);
  const hour = slot === 'morning' ? '09:15:00' : slot === 'afternoon' ? '14:30:00' : '20:45:00';
  return new Date(`${dateStr}T${hour}`).toISOString();
}

function compileSeeds(
  entries: DemoDaySeed[],
  referenceDate: string
): DailyLog[] {
  return entries.map((item) => {
    const date = addDays(referenceDate, item.offset);
    const checkIns: Partial<Record<CheckInSlot, CheckInEntry>> = {};
    const slotOrder: CheckInSlot[] = ['morning', 'afternoon', 'evening'];
    for (const slot of slotOrder) {
      const seed = item.slots[slot];
      if (!seed) continue;
      checkIns[slot] = {
        slot,
        moods: seed.moods,
        cues: seed.cues ?? [],
        partnerResponses: seed.partnerResponses ?? [],
        note: seed.note ?? '',
        updatedAt: makeIsoForOffsetAndSlot(referenceDate, item.offset, slot),
      };
    }

    return buildAggregatedDayLog({
      date,
      periodStatus: item.periodStatus,
      checkIns,
    });
  });
}

function buildStandardSeeds(): DemoDaySeed[] {
  const c1 = -63;
  const c2 = -34;
  const c3 = -6;

  return [
    {
      offset: c1,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Low / Withdrawn'],
          cues: ['Cramps / Headache / Bloating', 'Fatigue / Low energy'],
          partnerResponses: ['Helped with chores'],
          note: 'Period started early morning; made tea and handled breakfast.',
        },
        evening: {
          moods: ['Calm'],
          cues: ['Fatigue / Low energy'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Kept dinner simple and handled dishes.',
        },
      },
    },
    {
      offset: c1 + 1,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Sensitive'],
          cues: ['Cramps / Headache / Bloating', 'Poor sleep'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Woke up tired after rough sleep; picked up groceries on the way back.',
        },
      },
    },
    {
      offset: c1 + 2,
      periodStatus: 'yes',
      slots: {
        afternoon: {
          moods: ['Calm'],
          cues: ['Fatigue / Low energy'],
          partnerResponses: ['Gave space'],
          note: 'Easier afternoon, read quietly on the couch.',
        },
      },
    },
    {
      offset: c1 + 3,
      periodStatus: 'yes',
      slots: {
        evening: {
          moods: ['Calm'],
          note: 'Lighter day, energy returning.',
        },
      },
    },
    {
      offset: c1 + 8,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Energized', 'Affectionate'],
          note: 'Great morning walk together before work.',
        },
        evening: {
          moods: ['Calm', 'Affectionate'],
          note: 'Cooked dinner together without rushing.',
        },
      },
    },
    {
      offset: c1 + 12,
      periodStatus: 'no',
      slots: {
        afternoon: {
          moods: ['Energized', 'Calm'],
          note: 'Busy work project but feeling optimistic.',
        },
      },
    },
    {
      offset: c1 + 15,
      periodStatus: 'no',
      slots: {
        evening: {
          moods: ['Affectionate', 'Energized'],
          note: 'Dinner out with friends, good energy all evening.',
        },
      },
    },
    {
      offset: c1 + 19,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          cues: ['High stress / Work pressure'],
          note: 'Big deadline ahead today.',
        },
        afternoon: {
          moods: ['Stressed', 'Irritable'],
          cues: ['High stress / Work pressure'],
          partnerResponses: ['Listened without fixing'],
          note: 'Tough afternoon meeting; venting helped more than advice.',
        },
      },
    },
    {
      offset: c2 - 5,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          note: 'Steady morning start.',
        },
        evening: {
          moods: ['Sensitive'],
          cues: ['Lower social battery', 'Cravings'],
          partnerResponses: ['Checked in gently'],
          note: 'Energy dipped by evening; skipped midweek happy hour to stay home.',
        },
      },
    },
    {
      offset: c2 - 4,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Stressed'],
          cues: ['Poor sleep', 'High stress / Work pressure'],
          note: 'Slept poorly before a packed workday.',
        },
        afternoon: {
          moods: ['Irritable', 'Stressed'],
          cues: ['High stress / Work pressure'],
          partnerResponses: ['Gave space'],
          note: 'Small things felt overwhelming by mid-afternoon.',
        },
        evening: {
          moods: ['Low / Withdrawn'],
          cues: ['Lower social battery', 'Fatigue / Low energy'],
          partnerResponses: ['Listened without fixing', 'Planned a low-key night'],
          note: 'Quiet evening at home helped decompress.',
        },
      },
    },
    {
      offset: c2 - 3,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          cues: ['Cravings'],
          note: 'Grabbed her favorite pastry and coffee.',
        },
        evening: {
          moods: ['Low / Withdrawn', 'Sensitive'],
          cues: ['Fatigue / Low energy', 'Lower social battery'],
          partnerResponses: ['Planned a low-key night', 'Helped with chores'],
          note: 'Picked up takeout and skipped heavy errands.',
        },
      },
    },
    {
      offset: c2 - 2,
      periodStatus: 'no',
      slots: {
        afternoon: {
          moods: ['Irritable'],
          cues: ['Cramps / Headache / Bloating', 'Lower social battery'],
          partnerResponses: ['Handled logistics / errands', 'Gave space'],
          note: 'Mild headache by late afternoon.',
        },
      },
    },
    {
      offset: c2,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Low / Withdrawn'],
          cues: ['Cramps / Headache / Bloating', 'Fatigue / Low energy'],
          partnerResponses: ['Helped with chores'],
          note: 'Day 1 of period; kept morning quiet.',
        },
        evening: {
          moods: ['Calm'],
          cues: ['Fatigue / Low energy'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Heating pad + early bedtime.',
        },
      },
    },
    {
      offset: c2 + 1,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Sensitive'],
          cues: ['Cramps / Headache / Bloating'],
        },
        evening: {
          moods: ['Calm'],
          partnerResponses: ['Checked in gently'],
          note: 'Much more comfortable by evening.',
        },
      },
    },
    {
      offset: c2 + 2,
      periodStatus: 'yes',
      slots: {
        afternoon: {
          moods: ['Calm'],
          cues: ['Fatigue / Low energy'],
          note: 'Steady day.',
        },
      },
    },
    {
      offset: c2 + 3,
      periodStatus: 'yes',
      slots: {
        evening: {
          moods: ['Calm'],
          note: '',
        },
      },
    },
    {
      offset: c2 + 7,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Energized', 'Calm'],
          note: 'Slept well, upbeat morning.',
        },
        evening: {
          moods: ['Calm', 'Affectionate'],
          note: 'Cooked dinner together.',
        },
      },
    },
    {
      offset: c2 + 11,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Energized', 'Affectionate'],
          note: 'Long Saturday hike, great energy.',
        },
      },
    },
    {
      offset: c2 + 14,
      periodStatus: 'no',
      slots: {
        evening: {
          moods: ['Affectionate', 'Energized'],
          note: 'Mid-cycle, social and relaxed.',
        },
      },
    },
    {
      offset: c2 + 20,
      periodStatus: 'no',
      slots: {
        afternoon: {
          moods: ['Stressed'],
          cues: ['High stress / Work pressure', 'Poor sleep'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Late client call and skipped lunch; work stress rather than anything else.',
        },
        evening: {
          moods: ['Irritable', 'Stressed'],
          cues: ['Lower social battery'],
          partnerResponses: ['Listened without fixing'],
          note: 'Still tense after work; quiet vent session helped.',
        },
      },
    },
    {
      offset: c3 - 5,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          note: 'Fine in the morning.',
        },
        evening: {
          moods: ['Sensitive'],
          cues: ['Lower social battery', 'Fatigue / Low energy'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Energy dropped by 7 PM; quiet night watching a film.',
        },
      },
    },
    {
      offset: c3 - 4,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Stressed'],
          cues: ['Poor sleep', 'Cravings'],
          note: 'Short night of sleep.',
        },
        afternoon: {
          moods: ['Irritable'],
          cues: ['High stress / Work pressure'],
          partnerResponses: ['Gave space'],
          note: 'Busy afternoon crunch.',
        },
        evening: {
          moods: ['Low / Withdrawn'],
          cues: ['Lower social battery', 'Fatigue / Low energy'],
          partnerResponses: ['Helped with chores'],
          note: 'Cleared kitchen before she got home.',
        },
      },
    },
    {
      offset: c3 - 3,
      periodStatus: 'no',
      slots: {
        evening: {
          moods: ['Sensitive', 'Low / Withdrawn'],
          cues: ['Cravings', 'Fatigue / Low energy', 'Lower social battery'],
          partnerResponses: ['Listened without fixing', 'Checked in gently'],
          note: 'Appreciated having no extra evening plans.',
        },
      },
    },
    {
      offset: c3 - 1,
      periodStatus: 'no',
      slots: {
        evening: {
          moods: ['Calm', 'Low / Withdrawn'],
          cues: ['Cramps / Headache / Bloating', 'Lower social battery'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Dull lower-back ache before bed.',
        },
      },
    },
    {
      offset: c3,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Low / Withdrawn'],
          cues: ['Cramps / Headache / Bloating', 'Fatigue / Low energy'],
          partnerResponses: ['Helped with chores', 'Handled logistics / errands'],
          note: 'Period started early morning.',
        },
      },
    },
    {
      offset: c3 + 1,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Sensitive'],
          cues: ['Cramps / Headache / Bloating'],
        },
        evening: {
          moods: ['Calm'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Much calmer evening.',
        },
      },
    },
    {
      offset: c3 + 2,
      periodStatus: 'yes',
      slots: {
        afternoon: {
          moods: ['Calm'],
          cues: ['Fatigue / Low energy'],
        },
      },
    },
    {
      offset: c3 + 3,
      periodStatus: 'yes',
      slots: {
        evening: {
          moods: ['Calm'],
          note: 'Period wrapping up.',
        },
      },
    },
    {
      offset: -1,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm', 'Energized'],
          note: 'Good sleep and unhurried breakfast.',
        },
        afternoon: {
          moods: ['Calm'],
          note: 'Steady afternoon rhythm.',
        },
        evening: {
          moods: ['Affectionate', 'Calm'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Evening walk and relaxed dinner.',
        },
      },
    },
    {
      offset: 0,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm', 'Energized'],
          note: 'Slept well; easy morning coffee together.',
        },
        afternoon: {
          moods: ['Stressed'],
          cues: ['High stress / Work pressure', 'Lower social battery'],
          partnerResponses: ['Checked in gently'],
          note: 'Back-to-back afternoon meetings; energy dipped by late afternoon.',
        },
      },
    },
  ];
}

function buildPerimenopauseSeeds(): DemoDaySeed[] {
  return [
    {
      offset: -41,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Low / Withdrawn'],
          cues: ['Sudden fatigue', 'Restless sleep'],
          partnerResponses: ['Helped with chores'],
          note: 'Surprise light bleed after a 6-week gap.',
        },
        evening: {
          moods: ['Calm'],
          cues: ['Temperature sensitivity'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Kept fan running and dinner light.',
        },
      },
    },
    {
      offset: -40,
      periodStatus: 'yes',
      slots: {
        afternoon: {
          moods: ['Calm'],
          cues: ['Sudden fatigue'],
          note: 'Light spotting only, resting quietly.',
        },
      },
    },
    {
      offset: -28,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Energized', 'Calm'],
          note: 'Slept 8 solid hours, felt clear-headed.',
        },
        evening: {
          moods: ['Affectionate', 'Calm'],
          note: 'Nice evening out with zero temperature dips.',
        },
      },
    },
    {
      offset: -21,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Sensitive'],
          cues: ['Night sweats / Hot flashes', 'Restless sleep'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Woke up around 3:30 AM feeling overheated; took morning school/errand drop-off.',
        },
        afternoon: {
          moods: ['Stressed'],
          cues: ['Brain fog', 'Sudden fatigue'],
          partnerResponses: ['Checked in gently'],
          note: 'Felt scattered during afternoon calls; wrote down grocery list so she didn’t have to.',
        },
        evening: {
          moods: ['Low / Withdrawn'],
          cues: ['Lower social battery', 'Temperature sensitivity'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Skipped dinner out and stayed cool at home.',
        },
      },
    },
    {
      offset: -17,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          cues: ['Restless sleep'],
          note: 'Lighter sleep but steady morning.',
        },
        evening: {
          moods: ['Irritable'],
          cues: ['Night sweats / Hot flashes', 'Lower social battery'],
          partnerResponses: ['Gave space', 'Helped with chores'],
          note: 'Sudden evening heat wave; swapped duvet for light cotton sheet.',
        },
      },
    },
    {
      offset: -12,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Energized', 'Affectionate'],
          note: 'Cool bedroom helped—woke up well rested.',
        },
        evening: {
          moods: ['Calm', 'Affectionate'],
          note: 'Long walk after dinner.',
        },
      },
    },
    {
      offset: -8,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Stressed'],
          cues: ['Night sweats / Hot flashes', 'Restless sleep'],
          partnerResponses: ['Helped with chores'],
          note: 'Warm night again; made iced herbal tea before work.',
        },
        afternoon: {
          moods: ['Irritable', 'Stressed'],
          cues: ['Brain fog', 'High stress / Work pressure'],
          partnerResponses: ['Listened without fixing'],
          note: 'Busy day on top of broken sleep; venting helped.',
        },
        evening: {
          moods: ['Calm'],
          cues: ['Sudden fatigue'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Early bedtime with thermostat lowered.',
        },
      },
    },
    {
      offset: -4,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          cues: ['Temperature sensitivity'],
          note: 'Mild chills after coffee, steady otherwise.',
        },
        afternoon: {
          moods: ['Low / Withdrawn'],
          cues: ['Sudden fatigue', 'Brain fog'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Energy dipped sharply around 3 PM.',
        },
      },
    },
    {
      offset: -1,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm', 'Energized'],
          note: 'Cool room, slept straight through the night.',
        },
        evening: {
          moods: ['Affectionate', 'Calm'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Relaxed shoulder rub and movie at home.',
        },
      },
    },
    {
      offset: 0,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Sensitive'],
          cues: ['Night sweats / Hot flashes', 'Restless sleep'],
          partnerResponses: ['Helped with chores'],
          note: 'Woke up warm around 4 AM; kept morning quiet with chilled water.',
        },
        afternoon: {
          moods: ['Stressed'],
          cues: ['Brain fog', 'Sudden fatigue'],
          partnerResponses: ['Checked in gently'],
          note: 'Afternoon energy slump—keeping tonight totally zero-pressure.',
        },
      },
    },
  ];
}

function buildPostmenopauseSeeds(): DemoDaySeed[] {
  return [
    {
      offset: -21,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Energized', 'Calm'],
          note: 'Morning walk together before work.',
        },
        evening: {
          moods: ['Affectionate'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Cooked dinner together and unplugged early.',
        },
      },
    },
    {
      offset: -16,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          cues: ['Restless sleep'],
          note: 'Lighter sleep overnight.',
        },
        afternoon: {
          moods: ['Stressed'],
          cues: ['High stress / Work pressure', 'Sudden fatigue'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Covered grocery run and pharmacy pickup.',
        },
        evening: {
          moods: ['Calm'],
          partnerResponses: ['Listened without fixing'],
          note: 'Long talk over herbal tea helped unwind.',
        },
      },
    },
    {
      offset: -11,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Energized', 'Affectionate'],
          note: 'Great sleep, upbeat start to the weekend.',
        },
        evening: {
          moods: ['Calm', 'Affectionate'],
          note: 'Dinner with close friends.',
        },
      },
    },
    {
      offset: -6,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          cues: ['Temperature sensitivity'],
          note: 'Preferred bedroom cooler overnight.',
        },
        afternoon: {
          moods: ['Irritable'],
          cues: ['High stress / Work pressure', 'Brain fog'],
          partnerResponses: ['Gave space'],
          note: 'Dense work schedule; gave quiet space until 6 PM.',
        },
        evening: {
          moods: ['Calm'],
          cues: ['Lower social battery'],
          partnerResponses: ['Helped with chores', 'Planned a low-key night'],
          note: 'Handled cleanup and kept night relaxed.',
        },
      },
    },
    {
      offset: -2,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm', 'Energized'],
          note: 'Well rested and relaxed.',
        },
        evening: {
          moods: ['Affectionate', 'Calm'],
          note: 'Looked at spots for our upcoming anniversary.',
        },
      },
    },
    {
      offset: -1,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm'],
          note: 'Easy morning coffee.',
        },
        afternoon: {
          moods: ['Energized'],
          note: 'Productive afternoon.',
        },
        evening: {
          moods: ['Affectionate', 'Calm'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Evening stroll after dinner.',
        },
      },
    },
    {
      offset: 0,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm', 'Energized'],
          note: 'Slept soundly; left a short note by her coffee.',
        },
        afternoon: {
          moods: ['Stressed'],
          cues: ['High stress / Work pressure', 'Lower social battery'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Busy afternoon commitments—already planning a calm evening.',
        },
      },
    },
  ];
}

/**
 * Generates realistic partner observations relative to today tailored to the chosen PartnerLifeStage.
 */
export function generateDemoLogs(
  referenceDate = toLocalDateString(new Date()),
  lifeStage: PartnerLifeStage = 'standard'
): DailyLog[] {
  if (lifeStage === 'perimenopause') {
    return compileSeeds(buildPerimenopauseSeeds(), referenceDate);
  }
  if (lifeStage === 'postmenopause') {
    return compileSeeds(buildPostmenopauseSeeds(), referenceDate);
  }
  return compileSeeds(buildStandardSeeds(), referenceDate);
}

export function generateDemoMilestones(
  referenceDate = toLocalDateString(new Date()),
  lifeStage: PartnerLifeStage = 'standard'
): RelationshipMilestone[] {
  const yearsAgoDate = (offsetDays: number, yearsBack: number): string => {
    const future = addDays(referenceDate, offsetDays);
    const [y, m, d] = future.split('-').map(Number);
    const targetYear = y - yearsBack;
    const safeDay = m === 2 && d === 29 ? 28 : d;
    return `${targetYear}-${String(m).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
  };

  const baseYears = lifeStage === 'postmenopause' ? 18 : lifeStage === 'perimenopause' ? 12 : 3;
  const birthdayAgeYears = lifeStage === 'postmenopause' ? 54 : lifeStage === 'perimenopause' ? 46 : 31;

  return [
    {
      id: 'demo-anniversary',
      preset: 'Anniversary',
      label: 'Anniversary',
      date: yearsAgoDate(9, baseYears),
      repeatsAnnually: true,
      notes: 'Mentioned wanting to revisit that small Italian spot near the riverfront.',
      plannedOccurrenceYear: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-first-date',
      preset: 'First Date',
      label: 'First Date',
      date: yearsAgoDate(20, baseYears + 1),
      repeatsAnnually: true,
      notes: 'Loves dark sea-salt chocolate and relaxed walks with coffee.',
      plannedOccurrenceYear: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-birthday',
      preset: 'Birthday',
      label: 'Her Birthday',
      date: yearsAgoDate(26, birthdayAgeYears),
      repeatsAnnually: true,
      notes: 'Loves pistachio cake, peonies, and mentioned eyeing a new linen robe.',
      plannedOccurrenceYear: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-day-met',
      preset: 'Day We Met',
      label: 'Day We Met',
      date: yearsAgoDate(54, baseYears + 1),
      repeatsAnnually: true,
      notes: 'Met at the neighborhood bookstore; still loves handwritten notes.',
      plannedOccurrenceYear: null,
      createdAt: new Date().toISOString(),
    },
  ];
}

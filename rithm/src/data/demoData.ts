import type {
  CheckInEntry,
  CheckInSlot,
  ConnectionStylePreferences,
  DailyLog,
  LoveNoteState,
  MoodTone,
  PartnerLifeStage,
  PartnerPreferencesProfile,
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
  likes?: string[];
  dislikes?: string[];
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
        likes: seed.likes ?? [],
        dislikes: seed.dislikes ?? [],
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
          moods: ['Flat / withdrawn'],
          cues: ['Cramps / Headache / Bloating', 'Fatigue / Low energy'],
          partnerResponses: ['Helped with chores'],
          note: 'Period started early morning; made tea and handled breakfast.',
        },
        evening: {
          moods: ['Calm & centered'],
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
          moods: ['Sensitive / teary'],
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
          moods: ['Calm & centered'],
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
          moods: ['Grateful / appreciative', 'Calm & centered'],
          note: 'Lighter day, energy returning.',
        },
      },
    },
    {
      offset: c1 + 8,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Upbeat & optimistic', 'Warm & connected'],
          cues: ['High energy / rested', 'Calm & grounded'],
          note: 'Great morning walk together before work.',
        },
        evening: {
          moods: ['Warm & connected', 'Playful & lighthearted'],
          cues: ['Affectionate / chatty'],
          note: 'Cooked dinner together without rushing.',
        },
      },
    },
    {
      offset: c1 + 12,
      periodStatus: 'no',
      slots: {
        afternoon: {
          moods: ['Confident & energized', 'Calm & centered'],
          cues: ['Focused / motivated', 'Feeling strong / comfortable'],
          note: 'Busy work project but feeling optimistic and sharp.',
        },
      },
    },
    {
      offset: c1 + 15,
      periodStatus: 'no',
      slots: {
        evening: {
          moods: ['Warm & connected', 'Playful & lighthearted'],
          cues: ['Upbeat / playful', 'Affectionate / chatty'],
          note: 'Dinner out with friends, good energy all evening.',
        },
      },
    },
    {
      offset: c1 + 19,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm & centered'],
          cues: ['High stress / Work pressure'],
          note: 'Big deadline ahead today.',
        },
        afternoon: {
          moods: ['Anxious / tense', 'Irritable'],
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
          moods: ['Calm & centered'],
          note: 'Steady morning start.',
        },
        evening: {
          moods: ['Sensitive / teary'],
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
          moods: ['Anxious / tense'],
          cues: ['Poor sleep', 'High stress / Work pressure'],
          note: 'Slept poorly before a packed workday.',
        },
        afternoon: {
          moods: ['Irritable', 'Overwhelmed'],
          cues: ['High stress / Work pressure'],
          partnerResponses: ['Gave space'],
          note: 'Small things felt overwhelming by mid-afternoon.',
        },
        evening: {
          moods: ['Flat / withdrawn'],
          cues: ['Lower social battery', 'Fatigue / Low energy'],
          partnerResponses: ['Listened without fixing', 'Planned a low-key night'],
          note: 'Quiet evening at home helped decompress.',
          likes: ['early bedtime', 'dark sea-salt chocolate'],
          dislikes: ['loud restaurants', 'unsolicited advice'],
        },
      },
    },
    {
      offset: c2 - 3,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Grateful / appreciative'],
          cues: ['Cravings'],
          note: 'Grabbed her favorite pastry and coffee.',
        },
        evening: {
          moods: ['Flat / withdrawn', 'Sensitive / teary'],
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
          moods: ['Irritable', 'Overwhelmed'],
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
          moods: ['Flat / withdrawn'],
          cues: ['Cramps / Headache / Bloating', 'Fatigue / Low energy'],
          partnerResponses: ['Helped with chores'],
          note: 'Day 1 of period; kept morning quiet.',
        },
        evening: {
          moods: ['Calm & centered', 'Grateful / appreciative'],
          cues: ['Fatigue / Low energy'],
          partnerResponses: ['Planned a low-key night'],
          note: 'Heating pad + early bedtime.',
          likes: ['foot rub', 'heating pad'],
          dislikes: ['bright lights'],
        },
      },
    },
    {
      offset: c2 + 1,
      periodStatus: 'yes',
      slots: {
        morning: {
          moods: ['Sensitive / teary'],
          cues: ['Cramps / Headache / Bloating'],
        },
        evening: {
          moods: ['Calm & centered'],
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
          moods: ['Calm & centered'],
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
          moods: ['Upbeat & optimistic'],
          note: '',
        },
      },
    },
    {
      offset: c2 + 7,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Confident & energized', 'Upbeat & optimistic'],
          cues: ['High energy / rested', 'Focused / motivated'],
          note: 'Slept well, upbeat morning.',
          likes: ['iced matcha'],
        },
        evening: {
          moods: ['Warm & connected', 'Grateful / appreciative'],
          cues: ['Affectionate / chatty'],
          note: 'Cooked dinner together.',
        },
      },
    },
    {
      offset: c2 + 11,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Confident & energized', 'Playful & lighthearted'],
          cues: ['Feeling strong / comfortable', 'Upbeat / playful'],
          note: 'Long Saturday hike, great energy.',
        },
      },
    },
    {
      offset: c2 + 14,
      periodStatus: 'no',
      slots: {
        evening: {
          moods: ['Warm & connected', 'Playful & lighthearted'],
          cues: ['Upbeat / playful', 'Affectionate / chatty'],
          note: 'Mid-cycle, social and relaxed.',
        },
      },
    },
    {
      offset: c2 + 20,
      periodStatus: 'no',
      slots: {
        afternoon: {
          moods: ['Anxious / tense'],
          cues: ['High stress / Work pressure', 'Poor sleep'],
          partnerResponses: ['Tried to fix instead of listen'],
          note: 'Late client call and skipped lunch; jumped into advice mode too fast before realizing she just needed to vent.',
        },
        evening: {
          moods: ['Irritable', 'Overwhelmed'],
          cues: ['Lower social battery'],
          partnerResponses: ['Listened without fixing', 'Patient & present'],
          note: 'Owned jumping straight to fixes earlier and just listened quietly over tea.',
        },
      },
    },
    {
      offset: c3 - 5,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm & centered'],
          note: 'Fine in the morning.',
        },
        evening: {
          moods: ['Sensitive / teary'],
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
          moods: ['Anxious / tense'],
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
          moods: ['Flat / withdrawn'],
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
          moods: ['Sensitive / teary', 'Flat / withdrawn'],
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
          moods: ['Overwhelmed', 'Flat / withdrawn'],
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
          moods: ['Flat / withdrawn'],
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
          moods: ['Sensitive / teary'],
          cues: ['Cramps / Headache / Bloating'],
        },
        evening: {
          moods: ['Calm & centered'],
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
          moods: ['Calm & centered'],
          cues: ['Fatigue / Low energy'],
        },
      },
    },
    {
      offset: c3 + 3,
      periodStatus: 'yes',
      slots: {
        evening: {
          moods: ['Upbeat & optimistic'],
          note: 'Period wrapping up.',
        },
      },
    },
    {
      offset: -2,
      periodStatus: 'no',
      slots: {
        afternoon: {
          moods: ['Anxious / tense'],
          cues: ['High stress / Work pressure'],
          partnerResponses: ['Distracted / on phone', 'Stressed / low bandwidth'],
          note: 'Caught myself scrolling work email while she was talking; felt stretched thin.',
        },
        evening: {
          moods: ['Calm & centered', 'Warm & connected'],
          cues: ['Calm & grounded'],
          partnerResponses: ['Patient & present', 'Helped with chores'],
          note: 'Left phone in the bedroom, apologized cleanly, and cooked dinner together.',
        },
      },
    },
    {
      offset: -1,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm & centered', 'Upbeat & optimistic'],
          cues: ['High energy / rested', 'Calm & grounded'],
          partnerResponses: ['Calm & steady'],
          note: 'Good sleep and unhurried breakfast.',
        },
        afternoon: {
          moods: ['Confident & energized'],
          cues: ['Focused / motivated'],
          note: 'Steady afternoon rhythm.',
        },
        evening: {
          moods: ['Warm & connected', 'Playful & lighthearted'],
          cues: ['Affectionate / chatty', 'Upbeat / playful'],
          partnerResponses: ['Planned a low-key night', 'Affectionate & warm'],
          note: 'Evening walk and relaxed dinner.',
        },
      },
    },
    {
      offset: 0,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Warm & connected', 'Upbeat & optimistic'],
          cues: ['High energy / rested', 'Calm & grounded'],
          partnerResponses: ['Affectionate & warm'],
          note: 'Slept well; easy morning coffee together.',
        },
        afternoon: {
          moods: ['Anxious / tense'],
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
          moods: ['Flat / withdrawn'],
          cues: ['Sudden fatigue', 'Restless sleep'],
          partnerResponses: ['Helped with chores'],
          note: 'Surprise light bleed after a 6-week gap.',
        },
        evening: {
          moods: ['Calm & centered'],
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
          moods: ['Calm & centered'],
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
          moods: ['Confident & energized', 'Upbeat & optimistic'],
          cues: ['High energy / rested', 'Focused / motivated'],
          note: 'Slept 8 solid hours, felt clear-headed.',
        },
        evening: {
          moods: ['Warm & connected', 'Playful & lighthearted'],
          cues: ['Upbeat / playful', 'Affectionate / chatty'],
          note: 'Nice evening out with zero temperature dips.',
        },
      },
    },
    {
      offset: -21,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Sensitive / teary'],
          cues: ['Night sweats / Hot flashes', 'Restless sleep'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Woke up around 3:30 AM feeling overheated; took morning school/errand drop-off.',
          likes: ['chilled herbal tea', 'cool bedroom airflow'],
          dislikes: ['heavy blankets', 'rushed mornings'],
        },
        afternoon: {
          moods: ['Overwhelmed', 'Anxious / tense'],
          cues: ['Brain fog', 'Sudden fatigue'],
          partnerResponses: ['Checked in gently'],
          note: 'Felt scattered during afternoon calls; wrote down grocery list so she didn’t have to.',
        },
        evening: {
          moods: ['Flat / withdrawn'],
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
          moods: ['Calm & centered'],
          cues: ['Restless sleep', 'Calm & grounded'],
          note: 'Lighter sleep but steady morning.',
        },
        evening: {
          moods: ['Irritable'],
          cues: ['Night sweats / Hot flashes', 'Lower social battery'],
          partnerResponses: ['Got impatient / snapped', 'Helped with chores'],
          note: 'Snapped briefly about dinner timing before catching myself; apologized and swapped duvet for light cotton sheet.',
        },
      },
    },
    {
      offset: -12,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Confident & energized', 'Warm & connected'],
          cues: ['High energy / rested', 'Feeling strong / comfortable'],
          partnerResponses: ['Calm & steady'],
          note: 'Cool bedroom helped—woke up well rested.',
        },
        evening: {
          moods: ['Grateful / appreciative', 'Warm & connected'],
          cues: ['Calm & grounded', 'Affectionate / chatty'],
          partnerResponses: ['Patient & present'],
          note: 'Long walk after dinner.',
        },
      },
    },
    {
      offset: -8,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Anxious / tense'],
          cues: ['Night sweats / Hot flashes', 'Restless sleep'],
          partnerResponses: ['Helped with chores'],
          note: 'Warm night again; made iced herbal tea before work.',
        },
        afternoon: {
          moods: ['Irritable', 'Overwhelmed'],
          cues: ['Brain fog', 'High stress / Work pressure'],
          partnerResponses: ['Listened without fixing'],
          note: 'Busy day on top of broken sleep; venting helped.',
        },
        evening: {
          moods: ['Calm & centered', 'Grateful / appreciative'],
          cues: ['Sudden fatigue'],
          partnerResponses: ['Planned a low-key night', 'Calm & steady'],
          note: 'Early bedtime with thermostat lowered.',
        },
      },
    },
    {
      offset: -4,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm & centered'],
          cues: ['Temperature sensitivity'],
          note: 'Mild chills after coffee, steady otherwise.',
        },
        afternoon: {
          moods: ['Flat / withdrawn'],
          cues: ['Sudden fatigue', 'Brain fog'],
          partnerResponses: ['Forgot / dropped the ball'],
          note: 'Forgot the afternoon pharmacy pickup; owned it cleanly without excuses.',
        },
        evening: {
          moods: ['Calm & centered', 'Grateful / appreciative'],
          cues: ['Calm & grounded'],
          partnerResponses: ['Handled logistics / errands', 'Patient & present'],
          note: 'Picked up pharmacy order right after work and brought chilled herbal tea.',
        },
      },
    },
    {
      offset: -1,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Upbeat & optimistic', 'Calm & centered'],
          cues: ['High energy / rested', 'Calm & grounded'],
          note: 'Cool room, slept straight through the night.',
        },
        evening: {
          moods: ['Warm & connected', 'Playful & lighthearted'],
          cues: ['Upbeat / playful', 'Affectionate / chatty'],
          partnerResponses: ['Planned a low-key night', 'Affectionate & warm'],
          note: 'Relaxed shoulder rub and movie at home.',
        },
      },
    },
    {
      offset: 0,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Sensitive / teary'],
          cues: ['Night sweats / Hot flashes', 'Restless sleep'],
          partnerResponses: ['Helped with chores'],
          note: 'Woke up warm around 4 AM; kept morning quiet with chilled water.',
        },
        afternoon: {
          moods: ['Overwhelmed'],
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
          moods: ['Upbeat & optimistic', 'Calm & centered'],
          cues: ['High energy / rested', 'Feeling strong / comfortable'],
          note: 'Morning walk together before work.',
        },
        evening: {
          moods: ['Warm & connected', 'Grateful / appreciative'],
          cues: ['Calm & grounded', 'Affectionate / chatty'],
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
          moods: ['Calm & centered'],
          cues: ['Restless sleep'],
          note: 'Lighter sleep overnight.',
        },
        afternoon: {
          moods: ['Overwhelmed', 'Anxious / tense'],
          cues: ['High stress / Work pressure', 'Sudden fatigue'],
          partnerResponses: ['Handled logistics / errands'],
          note: 'Covered grocery run and pharmacy pickup.',
        },
        evening: {
          moods: ['Grateful / appreciative'],
          cues: ['Calm & grounded'],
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
          moods: ['Confident & energized', 'Playful & lighthearted'],
          cues: ['High energy / rested', 'Upbeat / playful'],
          note: 'Great sleep, upbeat start to the weekend.',
        },
        evening: {
          moods: ['Warm & connected', 'Upbeat & optimistic'],
          cues: ['Affectionate / chatty'],
          note: 'Dinner with close friends.',
        },
      },
    },
    {
      offset: -6,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm & centered'],
          cues: ['Temperature sensitivity'],
          note: 'Preferred bedroom cooler overnight.',
        },
        afternoon: {
          moods: ['Irritable'],
          cues: ['High stress / Work pressure', 'Brain fog'],
          partnerResponses: ['Got defensive / shut down', 'Stressed / low bandwidth'],
          note: 'Got defensive over a scheduling mix-up while stressed from work.',
        },
        evening: {
          moods: ['Calm & centered'],
          cues: ['Lower social battery'],
          partnerResponses: ['Helped with chores', 'Calm & steady', 'Planned a low-key night'],
          note: 'Apologized cleanly for shutting down earlier, handled kitchen cleanup, and kept night peaceful.',
        },
      },
    },
    {
      offset: -2,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Confident & energized', 'Calm & centered'],
          cues: ['High energy / rested', 'Focused / motivated'],
          partnerResponses: ['Calm & steady'],
          note: 'Well rested and relaxed.',
        },
        evening: {
          moods: ['Warm & connected', 'Upbeat & optimistic'],
          cues: ['Calm & grounded', 'Affectionate / chatty'],
          partnerResponses: ['Patient & present', 'Affectionate & warm'],
          note: 'Looked at spots for our upcoming anniversary.',
        },
      },
    },
    {
      offset: -1,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Calm & centered'],
          cues: ['Calm & grounded'],
          note: 'Easy morning coffee.',
        },
        afternoon: {
          moods: ['Confident & energized'],
          cues: ['Focused / motivated', 'Feeling strong / comfortable'],
          note: 'Productive afternoon.',
        },
        evening: {
          moods: ['Warm & connected', 'Playful & lighthearted'],
          cues: ['Upbeat / playful', 'Affectionate / chatty'],
          partnerResponses: ['Planned a low-key night', 'Patient & present'],
          note: 'Evening stroll after dinner.',
          likes: ['sunset neighborhood walk', 'fresh peonies'],
          dislikes: ['phone distractions at dinner', 'last-minute crowded plans'],
        },
      },
    },
    {
      offset: 0,
      periodStatus: 'no',
      slots: {
        morning: {
          moods: ['Playful & lighthearted', 'Warm & connected'],
          cues: ['High energy / rested', 'Upbeat / playful'],
          note: 'Slept soundly; left a short note by her coffee.',
        },
        afternoon: {
          moods: ['Anxious / tense'],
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

export function getDemoConnectionStyles(
  lifeStage: PartnerLifeStage = 'standard'
): ConnectionStylePreferences {
  if (lifeStage === 'perimenopause') {
    return { primary: 'acts', secondary: 'time' };
  }
  if (lifeStage === 'postmenopause') {
    return { primary: 'time', secondary: 'gifts' };
  }
  return { primary: 'acts', secondary: 'words' };
}

export function getDemoPreferencesProfile(
  lifeStage: PartnerLifeStage = 'standard',
  referenceDate = toLocalDateString(new Date())
): PartnerPreferencesProfile {
  const nowIso = new Date().toISOString();

  if (lifeStage === 'perimenopause') {
    return {
      likes: [
        {
          id: 'demo-like-peri-food-1',
          text: 'Mediterranean mezze bowls',
          polarity: 'like',
          category: 'foods',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -12),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-food-2',
          text: 'dark sea-salt chocolate',
          polarity: 'like',
          category: 'foods',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -8),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-drink-1',
          text: 'chilled peppermint tea',
          polarity: 'like',
          category: 'drinks',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -8),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-drink-2',
          text: 'iced oat flat white',
          polarity: 'like',
          category: 'drinks',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -1),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-rest-1',
          text: 'shaded garden bistro',
          polarity: 'like',
          category: 'restaurants',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -28),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-rest-2',
          text: 'quiet corner coffee bar',
          polarity: 'like',
          category: 'restaurants',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -4),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-act-1',
          text: 'quiet morning walk',
          polarity: 'like',
          category: 'activities',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -12),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-act-2',
          text: 'unhurried shoulder massage',
          polarity: 'like',
          category: 'activities',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -1),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-treat-1',
          text: 'linen cooling robe',
          polarity: 'like',
          category: 'treats',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -21),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-peri-treat-2',
          text: 'eucalyptus shower steamers',
          polarity: 'like',
          category: 'treats',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -8),
          createdAt: nowIso,
        },
      ],
      dislikes: [
        {
          id: 'demo-dislike-peri-1',
          text: 'heavy blankets',
          polarity: 'dislike',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -17),
          createdAt: nowIso,
        },
        {
          id: 'demo-dislike-peri-2',
          text: 'late noisy dinners',
          polarity: 'dislike',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -21),
          createdAt: nowIso,
        },
        {
          id: 'demo-dislike-peri-3',
          text: 'rushed mornings',
          polarity: 'dislike',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -8),
          createdAt: nowIso,
        },
      ],
    };
  }

  if (lifeStage === 'postmenopause') {
    return {
      likes: [
        {
          id: 'demo-like-post-food-1',
          text: 'artisan sourdough toast',
          polarity: 'like',
          category: 'foods',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -2),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-food-2',
          text: 'pistachio cake',
          polarity: 'like',
          category: 'foods',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -11),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-drink-1',
          text: 'Sauvignon Blanc',
          polarity: 'like',
          category: 'drinks',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -11),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-drink-2',
          text: 'chamomile tea',
          polarity: 'like',
          category: 'drinks',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -16),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-rest-1',
          text: 'riverfront Italian trattoria',
          polarity: 'like',
          category: 'restaurants',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -2),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-rest-2',
          text: 'neighborhood patio brunch café',
          polarity: 'like',
          category: 'restaurants',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -11),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-act-1',
          text: 'sunset neighborhood walk',
          polarity: 'like',
          category: 'activities',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -1),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-act-2',
          text: 'bookstore browsing',
          polarity: 'like',
          category: 'activities',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -21),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-treat-1',
          text: 'fresh peonies',
          polarity: 'like',
          category: 'treats',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -2),
          createdAt: nowIso,
        },
        {
          id: 'demo-like-post-treat-2',
          text: 'cashmere cozy socks',
          polarity: 'like',
          category: 'treats',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -6),
          createdAt: nowIso,
        },
      ],
      dislikes: [
        {
          id: 'demo-dislike-post-1',
          text: 'last-minute crowded plans',
          polarity: 'dislike',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -6),
          createdAt: nowIso,
        },
        {
          id: 'demo-dislike-post-2',
          text: 'phone distractions at dinner',
          polarity: 'dislike',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -1),
          createdAt: nowIso,
        },
        {
          id: 'demo-dislike-post-3',
          text: 'bright overhead lights',
          polarity: 'dislike',
          loggedPhase: 'Wellness',
          loggedDate: addDays(referenceDate, -6),
          createdAt: nowIso,
        },
      ],
    };
  }

  return {
    likes: [
      {
        id: 'demo-like-std-food-1',
        text: 'spicy tuna sushi',
        polarity: 'like',
        category: 'foods',
        loggedPhase: 'Follicular',
        loggedDate: addDays(referenceDate, -20),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-food-2',
        text: 'Thai green curry takeout',
        polarity: 'like',
        category: 'foods',
        loggedPhase: 'Late Luteal',
        loggedDate: addDays(referenceDate, -10),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-food-3',
        text: 'dark sea-salt chocolate',
        polarity: 'like',
        category: 'foods',
        loggedPhase: 'Late Luteal',
        loggedDate: addDays(referenceDate, -9),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-drink-1',
        text: 'iced matcha',
        polarity: 'like',
        category: 'drinks',
        loggedPhase: 'Follicular',
        loggedDate: addDays(referenceDate, -27),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-drink-2',
        text: 'oat flat white',
        polarity: 'like',
        category: 'drinks',
        loggedPhase: 'Follicular',
        loggedDate: addDays(referenceDate, -1),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-rest-1',
        text: 'corner booth Italian trattoria',
        polarity: 'like',
        category: 'restaurants',
        loggedPhase: 'Ovulation',
        loggedDate: addDays(referenceDate, -20),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-rest-2',
        text: 'neighborhood bakery café',
        polarity: 'like',
        category: 'restaurants',
        loggedPhase: 'Follicular',
        loggedDate: addDays(referenceDate, -1),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-act-1',
        text: 'sunset park walk',
        polarity: 'like',
        category: 'activities',
        loggedPhase: 'Follicular',
        loggedDate: addDays(referenceDate, -1),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-act-2',
        text: 'foot rub & home movie night',
        polarity: 'like',
        category: 'activities',
        loggedPhase: 'Menstrual',
        loggedDate: addDays(referenceDate, -34),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-treat-1',
        text: 'fresh peonies',
        polarity: 'like',
        category: 'treats',
        loggedPhase: 'Follicular',
        loggedDate: addDays(referenceDate, -15),
        createdAt: nowIso,
      },
      {
        id: 'demo-like-std-treat-2',
        text: 'cedarwood scented candle',
        polarity: 'like',
        category: 'treats',
        loggedPhase: 'Late Luteal',
        loggedDate: addDays(referenceDate, -10),
        createdAt: nowIso,
      },
    ],
    dislikes: [
      {
        id: 'demo-dislike-std-1',
        text: 'loud restaurants',
        polarity: 'dislike',
        loggedPhase: 'Late Luteal',
        loggedDate: addDays(referenceDate, -38),
        createdAt: nowIso,
      },
      {
        id: 'demo-dislike-std-2',
        text: 'unsolicited advice',
        polarity: 'dislike',
        loggedPhase: 'Late Luteal',
        loggedDate: addDays(referenceDate, -10),
        createdAt: nowIso,
      },
      {
        id: 'demo-dislike-std-3',
        text: 'bright lights',
        polarity: 'dislike',
        loggedPhase: 'Menstrual',
        loggedDate: addDays(referenceDate, -34),
        createdAt: nowIso,
      },
    ],
  };
}

export function getDemoLoveNoteState(
  referenceDate = toLocalDateString(new Date()),
  lifeStage: PartnerLifeStage = 'standard'
): LoveNoteState {
  const recentDates = [
    addDays(referenceDate, -24),
    addDays(referenceDate, -16),
    addDays(referenceDate, -8),
  ];
  return {
    lastLoveNoteDate: addDays(referenceDate, -8),
    nextLoveNoteTargetDate: referenceDate,
    givenCount:
      lifeStage === 'postmenopause' ? 6 : lifeStage === 'perimenopause' ? 4 : 3,
    recentDates,
  };
}


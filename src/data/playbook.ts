import type {
  CyclePhase,
  MoodTone,
  PhasePlaybookContent,
  PhysicalCue,
} from '../types/cycle';

export const PHASE_PLAYBOOKS: Record<CyclePhase, PhasePlaybookContent> = {
  Menstrual: {
    phase: 'Menstrual',
    windowSummary: 'Estimated Days 1–5 · Bleeding & physical recovery',
    overview:
      'Energy and physical comfort can dip while bleeding is heaviest. Warmth, physical relief, and small comfort gestures usually mean much more than grand plans.',
    thoughtfulGestures: [
      {
        title: 'Comfort snacks & dark chocolate',
        detail:
          'Pick up her favorite chocolate, warm herbal tea, or an easy comfort snack on your way home without being asked.',
      },
      {
        title: 'Lower-back or shoulder rub',
        detail:
          'Offer a slow, unhurried lower-back or foot rub while she relaxes on the couch—zero pressure or expectations attached.',
      },
      {
        title: 'Warmth setup',
        detail:
          'Prep a heating pad, fill a water bottle, or grab a warm blanket before she settles in for the evening.',
      },
      {
        title: 'Short reassuring note',
        detail:
          'Leave a brief sticky note or text (“Dinner is handled tonight—take it easy”) so she feels cared for without having to converse.',
      },
    ],
    practicalSupport: [
      'Handle dinner, dishes, or evening errands proactively without making an announcement about it.',
      'Protect downtime by trimming non-essential social commitments if she seems tired.',
      'Keep pain relievers, electrolytes, and comfort staples stocked quietly.',
    ],
    checkInPrompts: [
      '“I picked up your favorite chocolate and I’ve got dinner covered—want to just watch something easy tonight?”',
      '“Would a lower-back rub or a heating pad feel good right now?”',
      '“No need to figure everything out today. What can I take off your plate?”',
    ],
    whatToAvoid: [
      'Never dismiss frustration or real concerns as “just your period.”',
      'Avoid pushing high-energy outings or crowded plans if her battery is visibly low.',
      'Do not turn helping out into a scorecard or expect extra praise for baseline partnership.',
    ],
  },
  Follicular: {
    phase: 'Follicular',
    windowSummary: 'Estimated Days 6–12 · Post-period rebound',
    overview:
      'Physical discomfort often eases and energy or curiosity may gradually lift. This is a natural window for light spontaneity, appreciation notes, and shared plans.',
    thoughtfulGestures: [
      {
        title: 'Fresh flowers “just because”',
        detail:
          'Bring home simple seasonal flowers mid-week—unexpected gestures when nothing is wrong often land the deepest.',
      },
      {
        title: 'Handwritten appreciation note',
        detail:
          'Slip a short note into her bag or leave one by her coffee noting something specific you admire or appreciate about her.',
      },
      {
        title: 'Planned date night or coffee walk',
        detail:
          'Take initiative on a casual date—pick a spot, handle the reservation, and let her just show up.',
      },
      {
        title: 'Shared morning ritual',
        detail:
          'Make her coffee or breakfast before the day speeds up so you get 15 unrushed minutes together.',
      },
    ],
    practicalSupport: [
      'Suggest a walk, a date night, or tackling a shared weekend project together.',
      'Use calm evenings for practical household planning when neither of you is depleted.',
      'Notice what routines help her feel rested and keep those rhythms steady.',
    ],
    checkInPrompts: [
      '“I’d love to take you out this Friday—somewhere lively or a quiet dinner spot?”',
      '“How’s your energy feeling this week with everything on your schedule?”',
      '“I grabbed flowers on the way home because I was thinking about you today.”',
    ],
    whatToAvoid: [
      'Do not assume every day in this window automatically means high energy—sleep and workload still govern mood.',
      'Avoid over-scheduling every evening back to back.',
      'Do not bring up cycle tracking as a label or scoreboard during normal disagreements.',
    ],
  },
  Ovulation: {
    phase: 'Ovulation',
    windowSummary: 'Estimated Days 13–16 · Mid-cycle window',
    overview:
      'Mid-cycle can bring steadier confidence and social warmth for some women, while others notice mild mid-cycle aches or no shift at all. Lean into presence and genuine connection.',
    thoughtfulGestures: [
      {
        title: 'Thoughtful letter or voice note',
        detail:
          'Send a midday text or leave a short handwritten letter telling her specifically what you love about being with her.',
      },
      {
        title: 'Undivided evening attention',
        detail:
          'Put phones away over dinner or a walk—presence and eye contact often mean more than any gift.',
      },
      {
        title: 'Neck & shoulder massage',
        detail:
          'Offer a relaxing shoulder rub while unwinding together to help shake off mid-week tension.',
      },
      {
        title: 'Spontaneous treat or dessert',
        detail:
          'Surprise her with pastries, good chocolate, or takeout from her favorite spot to celebrate getting through the week.',
      },
    ],
    practicalSupport: [
      'Match her pace—lean into connection if she is feeling social, or keep things relaxed if life is busy.',
      'Be present and attentive during shared time without distraction.',
      'Keep an eye on sleep and hydration if her schedule has been running hot.',
    ],
    checkInPrompts: [
      '“Let’s put phones away tonight—want to cook together or head out somewhere fun?”',
      '“I appreciate how hard you’ve been working this week. How are you feeling today?”',
      '“You look great today—want to grab a drink or take a walk after work?”',
    ],
    whatToAvoid: [
      'Avoid treating a mid-cycle estimate as a rigid biological clock—ovulation timing shifts frequently.',
      'Do not assume warmth or affection means she has unlimited bandwidth for extra chores or favors.',
      'Avoid hovering or over-analyzing normal day-to-day mood changes.',
    ],
  },
  'Late Luteal': {
    phase: 'Late Luteal',
    windowSummary: 'Estimated 2–6 days before bleeding · Pre-period shift',
    overview:
      'In the days leading up to bleeding, lower patience, disrupted sleep, cravings, or heightened sensitivity can overlap with normal life stress. Low-pressure warmth, small treats, and fewer demands go a long way.',
    thoughtfulGestures: [
      {
        title: 'Chocolate or salty-sweet cravings stash',
        detail:
          'Quietly keep her favorite chocolate, fruit, or salty snack on hand—cravings often spike in the 2–5 days before bleeding.',
      },
      {
        title: 'Warming flowers or calming touch',
        detail:
          'A small bouquet or an unhurried back rub signals steady affection without asking her to entertain or reciprocate immediately.',
      },
      {
        title: 'No-reply-needed love note',
        detail:
          'Leave a brief note (“On your team today—no need to rush or reply”) so she feels supported even if her social battery is low.',
      },
      {
        title: 'Quiet evening buffer',
        detail:
          'Handle dinner, tidy the kitchen, and dim harsh lights before she winds down so home feels restful.',
      },
    ],
    practicalSupport: [
      'Simplify the evening: handle food, tidy common areas, and lower background noise or clutter.',
      'Offer steady presence without asking twenty questions about what she wants to do.',
      'Defer optional heavy debates or big household decisions to a calmer morning if tempers feel frayed.',
    ],
    checkInPrompts: [
      '“Rough day? I’m happy to just listen if you want to vent—no fixing.”',
      '“I picked up some chocolate and handled dinner. Want quiet time, company, or a back rub?”',
      '“No pressure to keep tonight’s plans if you’re tired—happy to stay in with you.”',
    ],
    whatToAvoid: [
      'Never say “Are you about to start your period?” or blame a legitimate disagreement on hormones.',
      'Avoid jumping straight into unsolicited problem-solving when she is venting.',
      'Do not take a lower social battery personally or push for immediate reassurance.',
    ],
  },
  Uncertain: {
    phase: 'Uncertain',
    windowSummary: 'Baseline observation · Building cycle context',
    overview:
      'Without enough logged period start dates yet, respond directly to how she slept, her workload, and what she is signaling today using simple, reliable gestures.',
    thoughtfulGestures: [
      {
        title: 'Small favorite treat or drink',
        detail:
          'Bring home her go-to tea, coffee, or chocolate without waiting for a special occasion.',
      },
      {
        title: 'Brief handwritten note',
        detail:
          'A two-line note appreciating something she handled this week builds steady warmth regardless of cycle phase.',
      },
      {
        title: '10-minute shoulder rub',
        detail:
          'Offer a quick shoulder or neck rub at the end of a long workday to help her decompress.',
      },
      {
        title: 'Simple flowers or fresh air',
        detail:
          'Pick up modest flowers or suggest a phone-free evening walk together.',
      },
    ],
    practicalSupport: [
      'Respond directly to today’s cues—fatigue, work load, or a quiet evening need—without guessing the phase.',
      'Log period start days when they happen so patterns become clearer over 2–3 cycles.',
      'Keep daily friction low with reliable follow-through on everyday responsibilities.',
    ],
    checkInPrompts: [
      '“How’s your headspace today—need company, quiet, or help getting something done?”',
      '“What would make tonight feel easiest for you?”',
      '“Want to talk it through, or should I grab takeout and give you a back rub?”',
    ],
    whatToAvoid: [
      'Avoid guessing or announcing a cycle phase when you do not have clear context.',
      'Do not force support she has not asked for if she is signaling she wants space.',
      'Never reduce complex emotions or stress to a single cause.',
    ],
  },
};

export interface StagePlaybookContent {
  title: string;
  windowSummary: string;
  overview: string;
  thoughtfulGestures: PhasePlaybookContent['thoughtfulGestures'];
  practicalSupport: string[];
  checkInPrompts: string[];
  whatToAvoid: string[];
  medicalNote: string;
}

export const PERIMENOPAUSE_PLAYBOOK: StagePlaybookContent = {
  title: 'Perimenopause & Irregular Rhythm Playbook',
  windowSummary: 'Symptom-first support · Sleep, temperature & energy shifts',
  overview:
    'During perimenopause, hormone fluctuations become irregular and unpredictable—meaning symptoms like night sweats, 3 AM waking, brain fog, and sudden fatigue matter much more than any calendar day count. Steady patience and practical comfort make a huge difference.',
  thoughtfulGestures: [
    {
      title: 'Keep the bedroom cool without debate',
      detail:
        'Lower the thermostat at night, set up a quiet bedside fan, or swap in lighter breathable cotton/linen bedding—small temperature adjustments protect her sleep.',
    },
    {
      title: 'Cold water & cooling relief ready',
      detail:
        'Keep chilled water on her nightstand, stock cooling eye masks or herbal iced tea, and take morning kitchen prep if she was awake in the night.',
    },
    {
      title: 'Gentle reassurance during brain fog',
      detail:
        'Leave brief sticky notes for shared reminders or calmly handle logistics without sighing or pointing out forgotten details.',
    },
    {
      title: 'Zero-pressure evening wind-down',
      detail:
        'Offer a slow shoulder rub, simple dinner, and an easy out from social plans when sudden fatigue hits late in the day.',
    },
  ],
  practicalSupport: [
    'Treat broken sleep seriously: if she had night sweats or woke at 3 AM, quietly absorb morning chores and keep evening expectations minimal.',
    'Do not push crowded dinners or late nights on evenings following poor sleep—stay flexible and low-key.',
    'Track which cues cluster together (e.g., restless sleep + brain fog + irritability) so neither of you takes a rough afternoon personally.',
  ],
  checkInPrompts: [
    '“You mentioned sleeping hot last night—want me to bump the thermostat down and switch out the heavier blanket?”',
    '“Zero pressure on tonight’s plans if your energy crashed. Happy to order food and keep things quiet.”',
    '“I put the calendar reminder on both our phones so you don’t have to hold it in your head today.”',
  ],
  whatToAvoid: [
    'Never tease about hot flashes, fan settings, or memory lapses during brain fog.',
    'Avoid relying on a strict 28-day calendar countdown when cycles are irregular or skipping months.',
    'Do not assume frustration or sudden exhaustion is exaggerated—nighttime sleep disruption compounds everything.',
  ],
  medicalNote:
    'If frequent hot flashes, night sweats, severe sleep loss, brain fog, or heavy/irregular bleeding disrupt her daily quality of life, supportive medical care from an OB-GYN or menopause-certified clinician (such as Menopause Society practitioners) offers evidence-based relief options.',
};

export const POSTMENOPAUSE_PLAYBOOK: StagePlaybookContent = {
  title: 'Daily Partnership & Wellness Playbook',
  windowSummary: 'Wellness & Milestones · Everyday care without cycle countdowns',
  overview:
    'Focus on day-to-day energy, sleep quality, stress load, and shared milestones. Paying attention to Morning, Afternoon, and Evening shifts helps you show up thoughtfully in everyday life without any cycle assumptions.',
  thoughtfulGestures: [
    {
      title: 'Thoughtful notes & unexpected flowers',
      detail:
        'Leave a short handwritten note by her coffee or pick up seasonal flowers mid-week—consistent appreciation keeps partnership warm.',
    },
    {
      title: 'Unrushed shoulder or back rub',
      detail:
        'Offer a 10-minute neck and shoulder massage after busy workdays or heavy errands to help her unwind.',
    },
    {
      title: 'Proactive evening comfort',
      detail:
        'Take dinner, dishes, or grocery runs off her list before she asks, especially after poor sleep or afternoon stress.',
    },
    {
      title: 'Planned quality time ahead of milestones',
      detail:
        'Use upcoming milestone countdowns to book favorite spots or prepare small meaningful touches well before the week gets busy.',
    },
  ],
  practicalSupport: [
    'Respond directly to today’s Morning, Afternoon, and Evening pulse—adapt dinner and plans to her real-time energy.',
    'Protect sleep quality with calm, screen-light evenings and comfortable room temperature.',
    'Use calmer mornings or weekends to plan upcoming trips, anniversaries, and shared goals together.',
  ],
  checkInPrompts: [
    '“How did you sleep last night? Want a quiet evening in or a walk after dinner?”',
    '“I handled groceries and dinner tonight—just take some time to relax.”',
    '“Our anniversary is coming up soon—want to go somewhere lively or keep it relaxed and cozy?”',
  ],
  whatToAvoid: [
    'Avoid assuming every tired evening is fixed by advice—often presence and handling chores helps most.',
    'Do not let milestones sneak up at the last minute when a little planning ahead makes her feel remembered.',
    'Avoid dismissing lingering sleep or temperature discomfort if it keeps recurring week after week.',
  ],
  medicalNote:
    'If persistent sleep disruption, temperature sensitivity, joint/mood changes, or unexplained fatigue interfere with daily comfort, encourage a supportive check-in with her physician for tailored wellness options.',
};

export interface CueTailoredGuidance {
  triggerLabel: string;
  suggestion: string;
}

export const MOOD_CUE_GUIDANCE: Partial<Record<MoodTone | PhysicalCue, CueTailoredGuidance>> = {
  Irritable: {
    triggerLabel: 'Irritable logged',
    suggestion:
      'Lower sensory and decision friction right now: skip rapid-fire questions, keep your tone calm, and avoid debating minor household details.',
  },
  Sensitive: {
    triggerLabel: 'Sensitive logged',
    suggestion:
      'Lead with reassurance and warmth. Listen attentively before offering perspective, and soften blunt feedback.',
  },
  'Low / Withdrawn': {
    triggerLabel: 'Low / Withdrawn logged',
    suggestion:
      'Give breathing room without disappearing. A brief, warm message (“Thinking of you, no rush to talk”) beats hovering.',
  },
  Stressed: {
    triggerLabel: 'Stressed logged',
    suggestion:
      'Separate life pressure from cycle assumptions—take one concrete logistical task off her evening list.',
  },
  'Poor sleep': {
    triggerLabel: 'Poor sleep logged',
    suggestion:
      'Keep tonight low-demand and protect an earlier wind-down window so she can catch up on rest.',
  },
  'Restless sleep': {
    triggerLabel: 'Restless sleep logged',
    suggestion:
      'Broken rest lowers patience and stamina all day—take morning errands or dinner off her plate and avoid heavy late-night talks.',
  },
  'Night sweats / Hot flashes': {
    triggerLabel: 'Night sweats / Hot flashes logged',
    suggestion:
      'Cool the bedroom, set out cold water, swap to lighter breathable bedding, and keep morning routines easy if she woke warm overnight.',
  },
  'Brain fog': {
    triggerLabel: 'Brain fog logged',
    suggestion:
      'Be extra patient with schedules or details today—handle errands and write down shared reminders without calling attention to forgetfulness.',
  },
  'Sudden fatigue': {
    triggerLabel: 'Sudden fatigue logged',
    suggestion:
      'Energy can drop abruptly even after a good morning. Drop optional plans with zero guilt and keep the evening calm and comfortable.',
  },
  'Temperature sensitivity': {
    triggerLabel: 'Temperature sensitivity logged',
    suggestion:
      'Adjust room airflow or thermostat proactively and keep chilled water or a light throw blanket handy depending on what feels comfortable.',
  },
  'Cramps / Headache / Bloating': {
    triggerLabel: 'Physical discomfort logged',
    suggestion:
      'Offer practical comfort (warm drink, heating pad, quiet room) and keep meals simple and easy on the stomach.',
  },
  'Lower social battery': {
    triggerLabel: 'Lower social battery logged',
    suggestion:
      'Offer an easy out on optional plans so she does not feel guilty canceling or staying home.',
  },
  'High stress / Work pressure': {
    triggerLabel: 'High work pressure logged',
    suggestion:
      'Remember that heavy work stress can mimic or amplify fatigue—treat the workload seriously and keep home calm.',
  },
};

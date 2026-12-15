import type {
  ConnectionStyleId,
  ConnectionStylePreferences,
  CyclePhase,
  MoodTone,
  PartnerLifeStage,
  PartnerPreferenceItem,
  PartnerResponseTag,
  PhasePlaybookContent,
  PhysicalCue,
} from '../types/cycle';
import {
  getConnectionStyleOption,
  isOffTrackResponse,
  isPositiveCue,
  isPositiveMood,
  isSensitiveMood,
} from './options';
import { formatListNaturally } from '../utils/preferencesMatcher';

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
  'Warm & connected': {
    triggerLabel: 'Warm & connected mood logged',
    suggestion:
      'Reciprocate her closeness—suggest an unhurried date night, kitchen dancing, or heartfelt phone-free conversation tonight.',
  },
  'Upbeat & optimistic': {
    triggerLabel: 'Upbeat & optimistic mood logged',
    suggestion:
      'Ride the bright momentum together—pitch a fun outing, try a new spot, or brainstorm a weekend adventure she is excited about.',
  },
  'Playful & lighthearted': {
    triggerLabel: 'Playful & lighthearted mood logged',
    suggestion:
      'Match her banter with playful energy—send a witty mid-day text, play a favorite board or card game, or plan a spontaneous treat.',
  },
  'Calm & centered': {
    triggerLabel: 'Calm & centered mood logged',
    suggestion:
      'Steady, peaceful energy opens space for an unhurried evening walk, meaningful catch-up, or relaxed shared planning.',
  },
  'Confident & energized': {
    triggerLabel: 'Confident & energized mood logged',
    suggestion:
      'Celebrate her drive and stamina—suggest an active adventure, dress up for dinner out, or tackle a shared creative project together.',
  },
  'Grateful / appreciative': {
    triggerLabel: 'Grateful / appreciative mood logged',
    suggestion:
      'Return the warmth specifically—tell her one concrete thing you appreciate about her today and keep the evening connection effortless.',
  },
  'Anxious / tense': {
    triggerLabel: 'Anxious / tense mood logged',
    suggestion:
      'Lower uncertainty and pressure right now—quietly handle an upcoming errand, offer calm reassurance, and skip rapid-fire questions.',
  },
  'Sensitive / teary': {
    triggerLabel: 'Sensitive / teary mood logged',
    suggestion:
      'Lead with gentle reassurance and steady warmth. Listen attentively without rushing to fix emotions, and soften any blunt feedback.',
  },
  Overwhelmed: {
    triggerLabel: 'Overwhelmed mood logged',
    suggestion:
      'Take decision load completely off her plate tonight—handle dinner and cleanup quietly, and keep choices down to simple, zero-pressure options.',
  },
  'Flat / withdrawn': {
    triggerLabel: 'Flat / withdrawn mood logged',
    suggestion:
      'Respect quiet breathing room without pulling away coldly. A brief reassuring text (“Thinking of you, zero rush to talk”) lands better than hovering.',
  },
  'High energy / rested': {
    triggerLabel: 'High energy / rested logged',
    suggestion:
      'Match her momentum today—pitch an energizing outing, evening walk, or fun dinner plan while her stamina is high.',
  },
  'Upbeat / playful': {
    triggerLabel: 'Upbeat / playful logged',
    suggestion:
      'Lean into banter, spontaneity, and lighthearted fun—try something new together or surprise her with a playful mid-day text.',
  },
  'Calm & grounded': {
    triggerLabel: 'Calm & grounded logged',
    suggestion:
      'Steady, unhurried energy makes this a great day for deeper conversation, planning an upcoming trip, or enjoying quality time without screens.',
  },
  'Affectionate / chatty': {
    triggerLabel: 'Affectionate / chatty logged',
    suggestion:
      'Reciprocate warmly: put your phone away, give her your full ear, and match her closeness with genuine compliments or affection.',
  },
  'Feeling strong / comfortable': {
    triggerLabel: 'Feeling strong / comfortable logged',
    suggestion:
      'Physical ease opens the door for active dates—a scenic hike, gym/walk session together, or dressing up for a lively night out.',
  },
  'Focused / motivated': {
    triggerLabel: 'Focused / motivated logged',
    suggestion:
      'Cheer on her momentum without interrupting deep focus—handle a quick background errand and celebrate what she tackled afterward.',
  },
  Energized: {
    triggerLabel: 'Energized mood logged',
    suggestion:
      'Channel the lift together—suggest an active date, try a new spot, or tackle a fun shared project side by side.',
  },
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

export interface ConnectionStylePlay {
  style: ConnectionStyleId;
  actionTitle: string;
  actionDetail: string;
  trySaying: string;
  sensitivityNote?: string;
}

export const PHASE_CONNECTION_STYLE_PLAYS: Record<
  CyclePhase,
  Record<ConnectionStyleId, ConnectionStylePlay>
> = {
  Menstrual: {
    words: {
      style: 'words',
      actionTitle: 'Low-pressure reassuring note',
      actionDetail:
        'Leave a brief two-line note or text reminding her she is appreciated and has zero obligations tonight.',
      trySaying:
        '“No need to push through tonight—I’ve got dinner handled and I’m really glad you’re resting.”',
    },
    acts: {
      style: 'acts',
      actionTitle: 'Take evening logistics completely off her plate',
      actionDetail:
        'Handle dinner, kitchen cleanup, heating pad setup, and any evening errands before she even thinks to ask.',
      trySaying:
        '“Dinner and dishes are already handled tonight—just sit back and take it easy.”',
    },
    time: {
      style: 'time',
      actionTitle: 'Calm, quiet company without conversation pressure',
      actionDetail:
        'Put your phone away and share an easy, low-stimulation evening—an unhurried show or quiet reading side by side.',
      trySaying:
        '“Want to curl up on the couch with something easy on, or would some quiet solo rest feel better?”',
    },
    touch: {
      style: 'touch',
      actionTitle: 'Slow lower-back rub or gentle warmth',
      actionDetail:
        'Offer an unhurried lower-back, foot, or shoulder rub alongside a warm blanket—with zero expectations attached.',
      trySaying:
        '“Would a gentle lower-back rub or holding hands on the couch feel good, or do you want a little physical space first?”',
      sensitivityNote:
        'Cramps, bloating, or fatigue can make heavy touch feel overwhelming—ask softly and follow her comfort pace.',
    },
    gifts: {
      style: 'gifts',
      actionTitle: 'Warm comfort care drop',
      actionDetail:
        'Pick up her favorite dark chocolate, herbal tea, electrolytes, or cozy socks on your way home.',
      trySaying:
        '“I grabbed your favorite chocolate and tea on the way back—left them on the counter for whenever you want them.”',
    },
  },
  Follicular: {
    words: {
      style: 'words',
      actionTitle: 'Specific, heartfelt appreciation',
      actionDetail:
        'Notice and voice something specific you admire about her—or slip a short encouraging note into her bag before work.',
      trySaying:
        '“I loved seeing how energized you were today—I’m genuinely proud of how you’ve been handling everything this week.”',
    },
    acts: {
      style: 'acts',
      actionTitle: 'Handle the planning & reservations',
      actionDetail:
        'Take initiative on weekend errands or book a casual date spot from start to finish so she just gets to show up.',
      trySaying:
        '“I handled our weekend errands and booked a spot for Friday—all you have to do is enjoy.”',
    },
    time: {
      style: 'time',
      actionTitle: 'Unrushed walk or shared morning coffee',
      actionDetail:
        'Carve out 20–30 phone-free minutes for an evening neighborhood walk, morning coffee, or trying a new activity together.',
      trySaying:
        '“Got 20 minutes for a phone-free walk or coffee together before things pick up today?”',
    },
    touch: {
      style: 'touch',
      actionTitle: 'Warm hugs & playful closeness',
      actionDetail:
        'Greet her with a longer six-second hug, reach for her hand on walks, or sit close while unwinding.',
      trySaying:
        '“Come here for a real hug—I’ve been looking forward to catching up with you all day.”',
    },
    gifts: {
      style: 'gifts',
      actionTitle: 'Mid-week flowers or coffee surprise',
      actionDetail:
        'Bring home simple seasonal flowers or her favorite pastry “just because” while energy is lifting.',
      trySaying:
        '“Saw these flowers on the way home and thought of you—hope your afternoon went well.”',
    },
  },
  Ovulation: {
    words: {
      style: 'words',
      actionTitle: 'Warm compliment or midday letter',
      actionDetail:
        'Send a thoughtful midday text or leave a short note telling her specifically what makes you feel connected to her.',
      trySaying:
        '“Just wanted to say you’ve been glowing this week—I really love spending evenings together like this.”',
    },
    acts: {
      style: 'acts',
      actionTitle: 'Clear the deck before date night',
      actionDetail:
        'Finish dishes, groceries, or prep work early so neither of you has lingering chores interrupting shared evening time.',
      trySaying:
        '“Everything for tomorrow morning is already set—tonight is completely ours.”',
    },
    time: {
      style: 'time',
      actionTitle: 'Undivided, phone-free connection',
      actionDetail:
        'Put phones in another room over dinner, ask curious open questions, and give her your full attention.',
      trySaying:
        '“Let’s put phones away tonight—want to cook together or head out somewhere lively?”',
    },
    touch: {
      style: 'touch',
      actionTitle: 'Relaxing shoulder massage & closeness',
      actionDetail:
        'Offer a slow neck-and-shoulder rub after work and lean into affectionate touch if her energy is upbeat.',
      trySaying:
        '“You look great today—come sit with me for a minute so I can rub your shoulders.”',
    },
    gifts: {
      style: 'gifts',
      actionTitle: 'Spontaneous favorite dessert or treat',
      actionDetail:
        'Surprise her with pastries, good chocolate, or a small meaningful token tied to something she mentioned recently.',
      trySaying:
        '“Picked up that dessert you mentioned last week so we can share it tonight.”',
    },
  },
  'Late Luteal': {
    words: {
      style: 'words',
      actionTitle: 'Zero-demand reassurance',
      actionDetail:
        'Send a brief, steady message (“On your team today—no need to reply”) and validate feelings without fixing.',
      trySaying:
        '“That sounds genuinely exhausting. I’m on your team tonight—happy to just listen with zero fixing.”',
    },
    acts: {
      style: 'acts',
      actionTitle: 'Quietly lower household friction',
      actionDetail:
        'Clear kitchen clutter, handle groceries and dinner without asking twenty questions, and dim harsh evening lights.',
      trySaying:
        '“I grabbed groceries and took care of dinner—nothing left on your list tonight.”',
    },
    time: {
      style: 'time',
      actionTitle: 'Low-key presence with easy pacing',
      actionDetail:
        'Stay close without over-scheduling—skip noisy plans and offer calm, unhurried company at home.',
      trySaying:
        '“Zero pressure to keep tonight’s plans if your battery is low—happy to just stay in together.”',
    },
    touch: {
      style: 'touch',
      actionTitle: 'Gentle, grounding touch (with a check-in)',
      actionDetail:
        'Offer a slow shoulder or back rub or a calm hug—keep touch steady rather than intense if she feels overstimulated.',
      trySaying:
        '“Want a slow shoulder rub to help unwind, or would quiet breathing room feel better right now?”',
      sensitivityNote:
        'Pre-period sensitivity or irritability can make unexpected or intense touch feel overstimulating—ask gently first.',
    },
    gifts: {
      style: 'gifts',
      actionTitle: 'Cravings stash & small comfort treats',
      actionDetail:
        'Quietly restock her favorite chocolate, salty-sweet snacks, or small bouquet so she feels thought of before asking.',
      trySaying:
        '“Picked up your favorite chocolate and snacks on the way home—tucked them in the kitchen for tonight.”',
    },
  },
  Uncertain: {
    words: {
      style: 'words',
      actionTitle: 'Two-line note of daily appreciation',
      actionDetail:
        'Mention one concrete thing she handled well this week—consistent verbal appreciation works in every window.',
      trySaying:
        '“Thank you for handling everything you took on this week—I appreciate you more than I say out loud.”',
    },
    acts: {
      style: 'acts',
      actionTitle: 'One unprompted task off her plate',
      actionDetail:
        'Pick one daily chore, errand, or meal prep task and complete it quietly before she notices it needs doing.',
      trySaying:
        '“I knocked out the errands and kitchen cleanup—what would make the rest of your evening easiest?”',
    },
    time: {
      style: 'time',
      actionTitle: '15-minute phone-free check-in',
      actionDetail:
        'Step away from screens together for a short walk or tea so she has your undivided attention.',
      trySaying:
        '“Got a few minutes to unplug together and catch up on how your day actually felt?”',
    },
    touch: {
      style: 'touch',
      actionTitle: '10-minute shoulder rub or warm hug',
      actionDetail:
        'Offer a grounded hug or brief neck-and-shoulder rub at the end of a workday, pacing to her energy.',
      trySaying:
        '“Rough workday? Happy to give you a 10-minute shoulder rub if that sounds good.”',
      sensitivityNote:
        'If she logged low energy or irritability today, check in softly before initiating longer physical touch.',
    },
    gifts: {
      style: 'gifts',
      actionTitle: 'Small favorite drink or treat',
      actionDetail:
        'Grab her go-to coffee, tea, or favorite sweet treat mid-week without waiting for a milestone.',
      trySaying:
        '“Grabbed your favorite drink while I was out—wanted to make your afternoon a little easier.”',
    },
  },
};

export const PERIMENOPAUSE_CONNECTION_STYLE_PLAYS: Record<
  ConnectionStyleId,
  ConnectionStylePlay
> = {
  words: {
    style: 'words',
    actionTitle: 'Patience & calm reassurance during fog or rough sleep',
    actionDetail:
      'Affirm her warmly without pointing out forgetfulness—leave helpful sticky notes and steady encouragement.',
    trySaying:
      '“After waking up hot last night, no wonder you’re tired—take tonight slow and don’t worry about a thing.”',
  },
  acts: {
    style: 'acts',
    actionTitle: 'Cool bedroom prep & morning chore coverage',
    actionDetail:
      'Lower the thermostat, set out chilled bedside water, swap to lighter bedding, and take morning errands if sleep broke.',
    trySaying:
      '“I set the fan up, put chilled water by the bed, and covered morning errands so you can catch up on rest.”',
  },
  time: {
    style: 'time',
    actionTitle: 'Flexible, unhurried company with zero stamina pressure',
    actionDetail:
      'Swap late noisy outings for calm daytime walks or an early relaxed dinner where leaving early is guilt-free.',
    trySaying:
      '“Zero pressure on tonight—if sudden fatigue hits, we can stay home cool and watch something easy.”',
  },
  touch: {
    style: 'touch',
    actionTitle: 'Gentle touch mindful of temperature sensitivity',
    actionDetail:
      'Offer hand-holding or a cool-room shoulder rub, and give physical breathing room whenever a warm flash hits.',
    trySaying:
      '“Would a gentle shoulder rub feel nice right now, or do you want cool air and a little space?”',
    sensitivityNote:
      'Hot flashes, night sweats, and temperature sensitivity can make body heat uncomfortable—always keep touch light and check in first.',
  },
  gifts: {
    style: 'gifts',
    actionTitle: 'Cooling comfort staples & thoughtful surprises',
    actionDetail:
      'Bring home breathable cotton loungewear, cooling eye masks, iced herbal tea, or her favorite treat just because.',
    trySaying:
      '“Picked up some chilled herbal tea and that treat you like—figured tonight called for an easy comfort upgrade.”',
  },
};

export const POSTMENOPAUSE_CONNECTION_STYLE_PLAYS: Record<
  ConnectionStyleId,
  ConnectionStylePlay
> = {
  words: {
    style: 'words',
    actionTitle: 'Consistent appreciation notes & meaningful compliments',
    actionDetail:
      'Leave a short handwritten note by her morning coffee or voice appreciation for the life you share day to day.',
    trySaying:
      '“I was thinking earlier about how grateful I am for you—thank you for everything you bring into our home.”',
  },
  acts: {
    style: 'acts',
    actionTitle: 'Proactive evening & errand relief',
    actionDetail:
      'Handle dinner, dishes, or grocery pickups before she asks—especially on busy workdays or after lighter sleep.',
    trySaying:
      '“Groceries and dinner are taken care of tonight—take the evening completely off your list.”',
  },
  time: {
    style: 'time',
    actionTitle: 'Unhurried walks & upcoming milestone planning together',
    actionDetail:
      'Put screens away after dinner for a quiet walk or sit together with tea to plan an upcoming trip or milestone.',
    trySaying:
      '“Want to take a quiet evening walk together and talk through ideas for your upcoming celebration?”',
  },
  touch: {
    style: 'touch',
    actionTitle: 'Unhurried shoulder rub & affectionate presence',
    actionDetail:
      'Offer a 10-minute neck-and-shoulder massage after busy days or hold hands on evening walks.',
    trySaying:
      '“Long day on your feet—sit down for a bit and let me give your shoulders a proper rub.”',
    sensitivityNote:
      'If restless sleep or temperature sensitivity is logged today, keep touch gentle and check if she prefers cooler air first.',
  },
  gifts: {
    style: 'gifts',
    actionTitle: 'Seasonal flowers & thoughtful milestone tokens',
    actionDetail:
      'Pick up fresh seasonal flowers mid-week or tuck away small gift ideas she mentions ahead of upcoming dates.',
    trySaying:
      '“Picked up fresh flowers for the table today—just wanted to brighten up the middle of the week.”',
  },
};

export const POSITIVE_CONNECTION_STYLE_PLAYS: Record<
  ConnectionStyleId,
  ConnectionStylePlay
> = {
  words: {
    style: 'words',
    actionTitle: 'Playful banter & specific heartfelt appreciation',
    actionDetail:
      'Match her upbeat, warm mood with a witty midday text, playful banter, or a genuine compliment celebrating how good today feels.',
    trySaying:
      '“Love your energy today—you’ve got such a bright vibe right now. Want to turn tonight into a spontaneous date?”',
  },
  acts: {
    style: 'acts',
    actionTitle: 'Clear the evening deck for a fun date or adventure',
    actionDetail:
      'Wrap up dinner prep or errands ahead of time and book a fun restaurant, walk, or shared adventure so the night stays effortless.',
    trySaying:
      '“I already knocked out our errands and lined up a fun plan for tonight—ready for an easy adventure together?”',
  },
  time: {
    style: 'time',
    actionTitle: 'Fun date idea, active walk, or shared adventure',
    actionDetail:
      'Make the most of warm, lighthearted energy—try a lively dinner spot, sunset walk, comedy show, or playful evening out with phones tucked away.',
    trySaying:
      '“Since we’ve both got great energy tonight, let’s get out for a fun date, sunset walk, or somewhere new!”',
  },
  touch: {
    style: 'touch',
    actionTitle: 'Playful closeness, warm hugs & affectionate energy',
    actionDetail:
      'Meet her warmth with an enthusiastic hug, holding hands out and about, kitchen dancing while cooking, or relaxed closeness.',
    trySaying:
      '“Come here—I’ve been wanting a real hug all day. Ready to make a fun night out of today?”',
  },
  gifts: {
    style: 'gifts',
    actionTitle: 'Celebratory treat, flowers, or playful surprise',
    actionDetail:
      'Pick up her favorite iced drink, pastries, or bright flowers “just because” to match an uplifting, connected day.',
    trySaying:
      '“Grabbed your favorite treat to match your great mood today—here’s to a really fun night together!”',
  },
};

export const SENSITIVE_CONNECTION_STYLE_PLAYS: Record<
  ConnectionStyleId,
  ConnectionStylePlay
> = {
  words: {
    style: 'words',
    actionTitle: 'Gentle reassurance with zero pressure to talk',
    actionDetail:
      'Offer calm, steady validation (“I’m on your team today, no rush to figure anything out”) and skip unsolicited problem-solving.',
    trySaying:
      '“Today sounds heavy, and you don’t have to carry it alone—I’m right on your team tonight with zero pressure.”',
  },
  acts: {
    style: 'acts',
    actionTitle: 'Quietly lift dinner, errands & decision load',
    actionDetail:
      'Handle food, kitchen cleanup, and background logistics quietly so she doesn’t have to make one more decision tonight.',
    trySaying:
      '“Dinner and evening chores are already covered tonight—take everything off your list and just breathe.”',
  },
  time: {
    style: 'time',
    actionTitle: 'Soft, low-stimulation company or quiet space',
    actionDetail:
      'Drop optional noisy plans and offer calm, unhurried presence—sitting quietly together or giving breathing room without taking distance personally.',
    trySaying:
      '“Zero pressure on tonight—happy to sit quietly with something easy on, or give you peaceful solo time to decompress.”',
  },
  touch: {
    style: 'touch',
    actionTitle: 'Soothing, check-in-first closeness (never demanding)',
    actionDetail:
      'Ask softly before offering a slow shoulder rub or calming hug, and respect immediately if quiet physical space feels best.',
    trySaying:
      '“Would a long quiet hug or gentle back rub feel comforting right now, or would breathing room feel better first?”',
    sensitivityNote:
      'Sensitive, anxious, overwhelmed, or withdrawn moods can make sudden or intense touch feel like too much—check in softly first.',
  },
  gifts: {
    style: 'gifts',
    actionTitle: 'Warm comfort drop without expectations',
    actionDetail:
      'Leave her favorite comforting snack, warm tea, or a quiet care staple on the counter so she feels remembered effortlessly.',
    trySaying:
      '“Left your favorite comfort treat in the kitchen—zero need to entertain or talk, just wanted to make tonight softer.”',
  },
};

export function evaluateCueEnergyMode(
  moods: MoodTone[],
  cues: PhysicalCue[]
): 'energized' | 'sensitive' | 'balanced' {
  const positiveMoodCount = moods.filter((m) => isPositiveMood(m)).length;
  const sensitiveMoodCount = moods.filter((m) => isSensitiveMood(m)).length;
  const positiveCueCount = cues.filter((c) => isPositiveCue(c)).length;
  const sensitiveCueCount = cues.filter((c) => !isPositiveCue(c)).length;

  const hasAcuteSensitiveCue =
    cues.includes('Cramps / Headache / Bloating') ||
    cues.includes('Night sweats / Hot flashes') ||
    cues.includes('Lower social battery') ||
    cues.includes('Sudden fatigue');

  // Any sensitive mood logged triggers gentle reassurance & low-pressure support
  if (sensitiveMoodCount > 0) {
    return 'sensitive';
  }

  if (positiveMoodCount + positiveCueCount > 0 && sensitiveCueCount === 0) {
    return 'energized';
  }

  if (
    positiveMoodCount + positiveCueCount >= 2 &&
    positiveMoodCount + positiveCueCount > sensitiveCueCount &&
    !hasAcuteSensitiveCue
  ) {
    return 'energized';
  }

  if (sensitiveCueCount > 0) {
    return 'sensitive';
  }

  return 'balanced';
}

export function getConnectionStylePlays(
  lifeStage: PartnerLifeStage,
  phase: CyclePhase
): Record<ConnectionStyleId, ConnectionStylePlay> {
  if (lifeStage === 'perimenopause') {
    return PERIMENOPAUSE_CONNECTION_STYLE_PLAYS;
  }
  if (lifeStage === 'postmenopause') {
    return POSTMENOPAUSE_CONNECTION_STYLE_PLAYS;
  }
  return PHASE_CONNECTION_STYLE_PLAYS[phase];
}

export function hasTouchSensitivityCues(
  moods: MoodTone[],
  cues: PhysicalCue[]
): boolean {
  return (
    moods.some((m) => isSensitiveMood(m)) ||
    cues.includes('Lower social battery') ||
    cues.includes('Night sweats / Hot flashes') ||
    cues.includes('Temperature sensitivity') ||
    cues.includes('Cramps / Headache / Bloating') ||
    cues.includes('Sudden fatigue')
  );
}

export interface RepairBehaviorGuidance {
  behavior: PartnerResponseTag;
  title: string;
  action: string;
  trySaying: string;
}

export const OFF_TRACK_REPAIR_GUIDANCE: Partial<
  Record<PartnerResponseTag, RepairBehaviorGuidance>
> = {
  'Got impatient / snapped': {
    behavior: 'Got impatient / snapped',
    title: 'Own the snappy tone cleanly without excuses',
    action:
      'Keep your apology direct in one or two sentences—do not blame your workload or justify the edge in your voice, then lower the temperature of the room.',
    trySaying:
      '“I snapped earlier and my tone wasn’t fair to you. I’m sorry—you didn’t deserve that, and I’m resetting now.”',
  },
  'Distracted / on phone': {
    behavior: 'Distracted / on phone',
    title: 'Put the phone in another room for 20 minutes',
    action:
      'Leave your phone out of sight, sit down with undivided attention, and invite her to pick back up whatever she was sharing.',
    trySaying:
      '“I realized I was distracted on my phone earlier—I put it in the other room. I want to actually listen now if you have a minute.”',
  },
  'Tried to fix instead of listen': {
    behavior: 'Tried to fix instead of listen',
    title: 'Step back from problem-solving and just listen',
    action:
      'Own that you jumped straight into solutions when she needed validation, then let her vent without interrupting or offering advice.',
    trySaying:
      '“I went straight into fix-it mode earlier when you just needed me to listen. I’m sorry—want to tell me the rest with zero advice from me?”',
  },
  'Got defensive / shut down': {
    behavior: 'Got defensive / shut down',
    title: 'Re-open gently without re-litigating the point',
    action:
      'Acknowledge pulling away or getting defensive once things are calmer—reopen the conversation warmly without demanding immediate reassurance.',
    trySaying:
      '“I got defensive and shut down earlier instead of staying present with you. I’m sorry for pulling back—I’m calm now and ready whenever you want to talk.”',
  },
  'Forgot / dropped the ball': {
    behavior: 'Forgot / dropped the ball',
    title: 'Own the miss and handle the fix right away',
    action:
      'Skip long excuses—name what you missed clearly, take care of it (or lock in a concrete fix) immediately, and relieve any extra friction.',
    trySaying:
      '“I dropped the ball on that—that’s on me, no excuse. I’m handling it right now so you don’t have to carry it.”',
  },
  'Stressed / low bandwidth': {
    behavior: 'Stressed / low bandwidth',
    title: 'Name your stress honestly without spilling it onto her',
    action:
      'Take 10 quiet minutes to decompress on your own so work pressure stops coloring your tone, then follow through on one calm, reliable action.',
    trySaying:
      '“I let my own stress spill into my mood earlier—I’m sorry about that. Give me ten minutes to reset so I can actually show up steady tonight.”',
  },
};

export interface TailoredRepairPlan {
  offTrackBehaviors: PartnerResponseTag[];
  headline: string;
  primaryStep: string;
  secondaryFollowThrough: string | null;
  trySaying: string;
  avoidReminder: string;
}

export function buildRepairGuidance(params: {
  partnerResponses: PartnerResponseTag[];
  connectionStyles: ConnectionStylePreferences;
  lifeStage: PartnerLifeStage;
  phase: CyclePhase;
  matchedLikes: PartnerPreferenceItem[];
  matchedDislikes: PartnerPreferenceItem[];
  touchSensitive?: boolean;
}): TailoredRepairPlan | null {
  const {
    partnerResponses,
    connectionStyles,
    lifeStage,
    phase,
    matchedLikes,
    matchedDislikes,
    touchSensitive = false,
  } = params;

  const offTrackBehaviors = partnerResponses.filter((r) => isOffTrackResponse(r));
  if (offTrackBehaviors.length === 0) return null;

  const primaryBehavior = offTrackBehaviors[0];
  const base = OFF_TRACK_REPAIR_GUIDANCE[primaryBehavior] ?? {
    behavior: primaryBehavior,
    title: 'Own the miss cleanly and reset the tone',
    action:
      'Offer a brief, clear apology without over-explaining and follow it with steady, low-pressure presence.',
    trySaying:
      '“I didn’t show up at my best earlier and I’m sorry. Let me reset tonight and take care of dinner.”',
  };

  const primaryOpt = getConnectionStyleOption(connectionStyles.primary);
  const secondaryOpt = connectionStyles.secondary
    ? getConnectionStyleOption(connectionStyles.secondary)
    : null;

  const likeText = matchedLikes[0]?.text;
  const dislikeList = formatListNaturally(matchedDislikes.map((d) => d.text));

  const stageNote = (() => {
    if (lifeStage === 'perimenopause') {
      return 'Keep the repair calm, unhurried, and mindful of sleep or temperature comfort—skip heavy late-night debates.';
    }
    if (lifeStage === 'postmenopause') {
      return 'Keep the reset grounded in steady everyday respect and unhurried evening peace.';
    }
    if (phase === 'Menstrual' || phase === 'Late Luteal') {
      return `She may already be carrying lower physical stamina or sensitivity (${phase} window), so keep your tone extra soft and expectations at zero.`;
    }
    if (phase === 'Follicular' || phase === 'Ovulation') {
      return `After owning it cleanly, a low-key reset walk or unhurried evening together fits this ${phase} window well.`;
    }
    return 'Keep the reset simple, sincere, and free of pressure.';
  })();

  const styleBridge = (() => {
    switch (connectionStyles.primary) {
      case 'acts':
        return `Since her primary style is ${primaryOpt.shortLabel}, pair your brief apology with immediate action—handle dinner, dishes, or the dropped errand quietly${likeText ? ` and line up ${likeText}` : ''}.`;
      case 'time':
        return `Since her primary style is ${primaryOpt.shortLabel}, follow your apology with 20 minutes of phone-free, undivided presence${likeText ? ` (like ${likeText} together)` : ''}.`;
      case 'touch':
        return touchSensitive
          ? `Because her style includes ${primaryOpt.shortLabel} and today has sensitivity cues, apologize verbally first and ask softly before offering a hug or rub—never use touch to rush past tension.`
          : `Since her primary style is ${primaryOpt.shortLabel}, own it verbally first, then offer a sincere, unhurried hug or shoulder rub if she seems open.`;
      case 'gifts':
        return `Since her primary style is ${primaryOpt.shortLabel}, own the moment in words first (don’t buy your way past accountability), then follow up with a small thoughtful gesture${likeText ? ` like ${likeText}` : ''}.`;
      case 'words':
      default:
        return `Since her primary style is ${primaryOpt.shortLabel}, clear, specific verbal ownership matters most—say what you did plainly without excuses, then give her room to respond.`;
    }
  })();

  const primaryStep = `${base.action} ${styleBridge} ${stageNote}`;

  const secondaryFollowThrough = (() => {
    if (offTrackBehaviors.length > 1) {
      const extraBehavior = offTrackBehaviors[1];
      const extraGuide = OFF_TRACK_REPAIR_GUIDANCE[extraBehavior];
      if (extraGuide) {
        return `Also address ${extraBehavior.toLowerCase()}: ${extraGuide.action}`;
      }
    }
    if (secondaryOpt) {
      switch (secondaryOpt.id) {
        case 'acts':
          return `Secondary follow-through (${secondaryOpt.shortLabel}): Take one recurring evening chore off her list tonight without announcing it.`;
        case 'time':
          return `Secondary follow-through (${secondaryOpt.shortLabel}): Keep screens away tonight so the rest of the evening feels calm and present.`;
        case 'words':
          return `Secondary follow-through (${secondaryOpt.shortLabel}): Leave a short two-line sticky note later reaffirming you’re on her team.`;
        case 'touch':
          return `Secondary follow-through (${secondaryOpt.shortLabel}): Check in gently later before offering physical closeness.`;
        case 'gifts':
          return `Secondary follow-through (${secondaryOpt.shortLabel}): Bring her a small favorite comfort staple${likeText ? ` (${likeText})` : ''} with zero strings attached.`;
      }
    }
    return likeText
      ? `Saved Like to weave in: Pair the reset with ${likeText} once the air is clear.`
      : null;
  })();

  const cleanBaseQuote = base.trySaying.replace(/^[“"]|[”"]$/g, '');
  const tailoredQuoteSuffix = (() => {
    if (likeText && dislikeList) {
      return ` No ${dislikeList} tonight—I’ve got things covered${connectionStyles.primary === 'time' ? ' and put my phone away' : ''} and lined up ${likeText} whenever you want it.`;
    }
    if (likeText) {
      return connectionStyles.primary === 'acts'
        ? ` I’ve already handled tonight’s cleanup and set out ${likeText} for you.`
        : connectionStyles.primary === 'time'
          ? ` Let’s take it easy with ${likeText}—phones tucked away.`
          : ` I also grabbed ${likeText} because I want tonight to feel easy for you.`;
    }
    if (dislikeList) {
      return ` I’m keeping tonight calm and skipping ${dislikeList}.`;
    }
    return '';
  })();

  const avoidReminder = dislikeList
    ? `Avoid ${dislikeList}, long defensive explanations, or blaming stress/cycle phase for your own reaction.`
    : 'Avoid long defensive explanations, keeping score, or blaming her cycle or your workday for how you reacted.';

  return {
    offTrackBehaviors,
    headline: base.title,
    primaryStep,
    secondaryFollowThrough,
    trySaying: `“${cleanBaseQuote}${tailoredQuoteSuffix}”`,
    avoidReminder,
  };
}


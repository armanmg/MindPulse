import { ClicheResponse, PolarisFieldTemplate } from './types';

// PRD Section 3.1: Default Cliche Responses (3 per mood)
export const DEFAULT_CLICHE_RESPONSES: Omit<ClicheResponse, 'id'>[] = [
  // 😊 حال خوب
  { mood: 'good', text: 'امروز به خودم افتخار می‌کنم', is_default: 1, sort_order: 1 },
  { mood: 'good', text: 'از لحظه‌ام لذت می‌برم', is_default: 1, sort_order: 2 },
  { mood: 'good', text: 'انرژیم بالاست و ازش استفاده می‌کنم', is_default: 1, sort_order: 3 },

  // 😔 حال بد
  { mood: 'bad', text: 'این هم می‌گذره', is_default: 1, sort_order: 1 },
  {
    mood: 'bad',
    text: 'حق دارم ناراحت باشم ولی اجازه نمی‌دم تعریفم کنه',
    is_default: 1,
    sort_order: 2,
  },
  {
    mood: 'bad',
    text: 'یه قدم کوچیک برای بهتر شدن برمی‌دارم',
    is_default: 1,
    sort_order: 3,
  },

  // 😐 بی‌حال
  { mood: 'neutral', text: 'لازم نیست همیشه پرانرژی باشم', is_default: 1, sort_order: 1 },
  { mood: 'neutral', text: 'یه استراحت کوتاه به خودم می‌دم', is_default: 1, sort_order: 2 },
  { mood: 'neutral', text: 'حتی یه کار کوچیک امروز کافیه', is_default: 1, sort_order: 3 },

  // 🏃 شلوغ
  { mood: 'busy', text: 'اولویتم رو مشخص می‌کنم', is_default: 1, sort_order: 1 },
  { mood: 'busy', text: 'نه گفتن هم یه مهارته', is_default: 1, sort_order: 2 },
  { mood: 'busy', text: 'فقط ۵ دقیقه برای خودم وقت می‌ذارم', is_default: 1, sort_order: 3 },
];

// PRD Section 3.5: Default Morning & Night Polaris Fields
export const DEFAULT_POLARIS_TEMPLATES: Omit<PolarisFieldTemplate, 'id'>[] = [
  // Morning (پولاریس صبح ☀️)
  {
    type: 'morning',
    question: 'امروز می‌خوام چه حسی داشته باشم؟',
    placeholder: 'مثلاً: آرام، متمرکز، شاد...',
    sort_order: 1,
    is_active: 1,
  },
  {
    type: 'morning',
    question: 'مهم‌ترین کار امروز چیه؟',
    placeholder: 'همون یک کاری که اگر انجام بشه روزم موفقه',
    sort_order: 2,
    is_active: 1,
  },
  {
    type: 'morning',
    question: 'یه چیزی که بابتش شکرگزارم؟',
    placeholder: 'هر چیزی، حتی کوچیک',
    sort_order: 3,
    is_active: 1,
  },
  {
    type: 'morning',
    question: 'یه جمله‌ای که امروز به خودم می‌گم؟',
    placeholder: 'جمله تأکیدی امروزت',
    sort_order: 4,
    is_active: 1,
  },

  // Night (پولاریس شب 🌙)
  {
    type: 'night',
    question: 'امروز چطور گذشت؟',
    placeholder: 'خلاصه روزت',
    sort_order: 1,
    is_active: 1,
  },
  {
    type: 'night',
    question: 'بهترین لحظه‌ی امروز؟',
    placeholder: 'حتی یه لحظه کوچیک',
    sort_order: 2,
    is_active: 1,
  },
  {
    type: 'night',
    question: 'یه چیزی که ازش یاد گرفتم؟',
    placeholder: 'درس امروز',
    sort_order: 3,
    is_active: 1,
  },
  {
    type: 'night',
    question: 'فردا می‌خوام چه چیزی رو بهتر انجام بدم؟',
    placeholder: 'بهبود فردا',
    sort_order: 4,
    is_active: 1,
  },
];

// PRD Section 5 & 6: Default Local Notification Schedule & Settings
export const DEFAULT_SETTINGS: Record<string, string> = {
  app_display_name: 'نبض ذهن',
  notif_polaris_morning: '08:00',
  notif_polaris_morning_on: 'true',
  notif_routine_morning: '08:00',
  notif_routine_morning_on: 'true',
  notif_routine_night: '22:00',
  notif_routine_night_on: 'true',
  notif_planning_tomorrow: '21:55',
  notif_planning_tomorrow_on: 'true',
  notifications_enabled: 'true',
  schema_version: '1.0.0',
};

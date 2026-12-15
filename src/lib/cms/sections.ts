import { ar, type Dictionary } from '@/dictionaries/ar';
import { en } from '@/dictionaries/en';
import { certifications, timeline } from '@/data/doctor';
import { doctorPortrait, heroImages } from '@/data/media';
import { introVideo, promoVideo } from '@/data/videos';
import type { IconKey } from '@/data/types';
import type { SectionExtra, SectionItem } from '@/lib/supabase/types';

/**
 * Registry of every editable block of page copy (table page_sections), used by the dashboard:
 * which fields each block has, labels in Arabic, and the website's current text as defaults
 * (so the doctor edits the existing wording instead of starting from blank fields).
 * The public components read the same keys — see `cms="…"` props and useSection('…').
 */

export type PageKey = 'home' | 'about' | 'services' | 'reviews' | 'videos' | 'articles' | 'contact';

export const PAGES: { key: PageKey; label: string; path: string }[] = [
  { key: 'home', label: 'الرئيسية', path: '/' },
  { key: 'about', label: 'عن الدكتور', path: '/about/' },
  { key: 'services', label: 'الخدمات', path: '/services/' },
  { key: 'reviews', label: 'آراء المرضى', path: '/reviews/' },
  { key: 'videos', label: 'الفيديوهات', path: '/videos/' },
  { key: 'articles', label: 'المقالات', path: '/articles/' },
  { key: 'contact', label: 'تواصل معنا', path: '/contact/' },
];

export type TextField = 'title' | 'subtitle' | 'body' | 'cta_primary' | 'cta_secondary';
export const TEXT_FIELDS: TextField[] = ['title', 'subtitle', 'body', 'cta_primary', 'cta_secondary'];

export interface FieldDef {
  label: string;
  multiline?: boolean;
  hint?: string;
}

export type ItemFieldType = 'text' | 'textarea' | 'lines' | 'icon' | 'image';

export interface ItemFieldDef {
  key: string;
  label: string;
  type: ItemFieldType;
  /** `image` fields only: upload folder + preview shape. */
  image?: { folder: string; aspect: '4/3' | '1/1' | '16/9' | '3/4'; hint?: string };
}

export interface SectionDef {
  key: string;
  page: PageKey;
  label: string;
  description?: string;
  fields: Partial<Record<TextField, FieldDef>>;
  /** image_url (+ optional extra_json.mobile_image_url). `builtIn` = what the site shows when empty. */
  image?: { label: string; hint?: string; folder: string; builtIn: string; mobile?: { builtIn: string } };
  /** extra_json.video_url + video_thumbnail_url */
  video?: { label: string; orientation: 'horizontal' | 'vertical'; builtInThumbnail: string };
  /** extra_json.list_ar / list_en — one entry per line */
  list?: { label: string; hint?: string };
  /** Extra bilingual one-line texts stored in extra_json (<key>_ar / <key>_en) */
  extras?: { key: string; label: string }[];
  /** extra_json.items */
  items?: { label: string; itemLabel: string; fields: ItemFieldDef[]; hint?: string };
  defaults: () => SectionValues;
}

export interface SectionValues {
  section_key: string;
  title_ar: string;
  title_en: string;
  subtitle_ar: string;
  subtitle_en: string;
  body_ar: string;
  body_en: string;
  cta_primary_ar: string;
  cta_primary_en: string;
  cta_secondary_ar: string;
  cta_secondary_en: string;
  image_url: string;
  extra_json: SectionExtra;
}

export const ICON_OPTIONS: { value: IconKey; label: string }[] = [
  { value: 'degree', label: 'شهادة / تخرج' },
  { value: 'award', label: 'جائزة' },
  { value: 'hospital', label: 'مستشفى' },
  { value: 'fellowship', label: 'زمالة / وسام' },
  { value: 'membership', label: 'عضوية' },
  { value: 'consultant', label: 'استشاري' },
  { value: 'colorectal', label: 'القولون' },
  { value: 'general', label: 'جراحة عامة' },
  { value: 'oncology', label: 'أورام' },
  { value: 'breast', label: 'الثدي' },
  { value: 'gastric', label: 'المعدة' },
  { value: 'liver', label: 'الكبد' },
  { value: 'gynecologic', label: 'نسائية' },
  { value: 'patients', label: 'مرضى' },
  { value: 'surgeries', label: 'جراحات' },
  { value: 'years', label: 'سنوات' },
  { value: 'satisfaction', label: 'رضا' },
  { value: 'conferences', label: 'مؤتمرات' },
];

// ─── default builders ──────────────────────────────────────────────────────

type Getter = (d: Dictionary) => string;

function values(key: string, map: Partial<Record<TextField, Getter>>, extra: SectionExtra = {}, image = ''): SectionValues {
  const out: SectionValues = {
    section_key: key,
    title_ar: '',
    title_en: '',
    subtitle_ar: '',
    subtitle_en: '',
    body_ar: '',
    body_en: '',
    cta_primary_ar: '',
    cta_primary_en: '',
    cta_secondary_ar: '',
    cta_secondary_en: '',
    image_url: image,
    extra_json: extra,
  };
  for (const field of TEXT_FIELDS) {
    const get = map[field];
    if (!get) continue;
    out[`${field}_ar`] = get(ar);
    out[`${field}_en`] = get(en);
  }
  return out;
}

/** Zip two locale lists of objects into bilingual items: [{ title }] + [{ title }] → [{ title_ar, title_en }]. */
function zipItems<T extends Record<string, unknown>>(
  arList: T[],
  enList: T[],
  keys: (keyof T & string)[],
  plain: Record<string, (i: number) => string> = {},
): SectionItem[] {
  return arList.map((item, i) => {
    const out: SectionItem = {};
    for (const k of keys) {
      const a = item[k];
      const e = enList[i]?.[k];
      out[`${k}_ar`] = Array.isArray(a) ? (a as string[]) : String(a ?? '');
      out[`${k}_en`] = Array.isArray(e) ? (e as string[]) : String(e ?? '');
    }
    for (const [k, get] of Object.entries(plain)) out[k] = get(i);
    return out;
  });
}

const lines = (list: string[]) => list.join('\n');
const paragraphs = (list: string[]) => list.join('\n\n');

const heroFields: SectionDef['fields'] = {
  title: { label: 'العنوان الرئيسي' },
  subtitle: { label: 'السطر الذهبي تحت العنوان' },
  body: { label: 'الوصف', multiline: true },
  cta_primary: { label: 'نص الزر الأول' },
  cta_secondary: { label: 'نص الزر الثاني' },
};

function hero(page: PageKey, primary: Getter, secondary: Getter): SectionDef {
  const images = heroImages[page];
  return {
    key: `hero_${page}`,
    page,
    label: 'البانر الرئيسي (Hero)',
    description: 'صورة الدكتور في المنتصف والنص على جانب واحد فقط — يفضّل صورة عرضية 2560×1080 للكمبيوتر وطولية 828×1300 للموبايل.',
    fields: heroFields,
    image: {
      label: 'صورة البانر (كمبيوتر)',
      hint: 'يُفضّل أن يكون الدكتور في منتصف الصورة مع خلفية هادئة على الجانبين.',
      folder: 'heroes',
      builtIn: images.desktop,
      mobile: { builtIn: images.mobile },
    },
    defaults: () =>
      values(`hero_${page}`, {
        title: (d) => d.hero[page].title,
        subtitle: (d) => d.hero[page].accent,
        body: (d) => d.hero[page].subtitle,
        cta_primary: primary,
        cta_secondary: secondary,
      }),
  };
}

function cta(page: PageKey, copy: (d: Dictionary) => { title: string; subtitle: string }): SectionDef {
  return {
    key: `cta_${page}`,
    page,
    label: 'بانر الحجز في آخر الصفحة (CTA)',
    description: 'سطران فوق أزرار واتساب والاتصال والحجز.',
    fields: { title: { label: 'العنوان' }, subtitle: { label: 'السطر الثاني', multiline: true } },
    defaults: () => values(`cta_${page}`, { title: (d) => copy(d).title, subtitle: (d) => copy(d).subtitle }),
  };
}

function heading(key: string, page: PageKey, label: string, get: (d: Dictionary) => { title: string; description: string }, ctaLabel?: [string, Getter]): SectionDef {
  return {
    key,
    page,
    label,
    fields: {
      title: { label: 'العنوان' },
      subtitle: { label: 'الوصف', multiline: true },
      ...(ctaLabel ? { cta_primary: { label: ctaLabel[0] } } : {}),
    },
    defaults: () =>
      values(key, {
        title: (d) => get(d).title,
        subtitle: (d) => get(d).description,
        ...(ctaLabel ? { cta_primary: ctaLabel[1] } : {}),
      }),
  };
}

const bookConsultation: Getter = (d) => d.common.bookConsultation;
const ourServices: Getter = (d) => d.common.ourServices;

// ─── the registry ──────────────────────────────────────────────────────────

export const SECTIONS: SectionDef[] = [
  // Home
  hero('home', (d) => d.common.bookNow, ourServices),
  {
    key: 'home_intro',
    page: 'home',
    label: 'نبذة عن الدكتور + الفيديو التعريفي',
    fields: {
      title: { label: 'العنوان' },
      body: { label: 'النبذة', multiline: true, hint: 'اترك سطرًا فارغًا بين كل فقرة والتي بعدها.' },
      cta_primary: { label: 'نص زر "تعرّف على الدكتور"' },
      cta_secondary: { label: 'نص زر الفيديو' },
    },
    list: { label: 'المؤهلات (سطر لكل مؤهل)' },
    image: { label: 'الصورة داخل الدائرة', folder: 'portraits', builtIn: doctorPortrait.src },
    video: { label: 'الفيديو التعريفي (أفقي 16:9)', orientation: 'horizontal', builtInThumbnail: introVideo.thumbnail },
    defaults: () =>
      values(
        'home_intro',
        {
          title: (d) => d.home.intro.title,
          body: (d) => paragraphs(d.home.intro.paragraphs),
          cta_primary: (d) => d.home.intro.cta,
          cta_secondary: (d) => d.home.intro.watch,
        },
        { list_ar: ar.home.intro.points, list_en: en.home.intro.points },
      ),
  },
  {
    key: 'home_stats',
    page: 'home',
    label: 'شريط الأرقام',
    description: 'الأرقام نفسها تُعدّل من قسم "الأسئلة الشائعة والأرقام".',
    fields: { title: { label: 'العنوان' } },
    defaults: () => values('home_stats', { title: (d) => d.home.stats.title }),
  },
  heading('home_featured', 'home', 'العمليات المميزة', (d) => d.home.featured, ['نص الزر', (d) => d.home.featured.cta]),
  {
    key: 'home_why',
    page: 'home',
    label: 'لماذا تختار الدكتور (4 نقاط)',
    fields: { title: { label: 'العنوان' }, subtitle: { label: 'الوصف', multiline: true }, cta_primary: { label: 'نص الزر' } },
    items: {
      label: 'النقاط',
      itemLabel: 'نقطة',
      fields: [
        { key: 'title', label: 'العنوان', type: 'text' },
        { key: 'text', label: 'الشرح', type: 'textarea' },
      ],
    },
    defaults: () =>
      values(
        'home_why',
        { title: (d) => d.home.why.title, subtitle: (d) => d.home.why.description, cta_primary: (d) => d.home.why.cta },
        { items: zipItems(ar.home.why.pillars, en.home.why.pillars, ['title', 'text']) },
      ),
  },
  {
    key: 'home_journey',
    page: 'home',
    label: 'رحلة المريض',
    fields: { title: { label: 'العنوان' }, subtitle: { label: 'الوصف', multiline: true } },
    items: {
      label: 'المراحل',
      itemLabel: 'مرحلة',
      fields: [
        { key: 'title', label: 'العنوان', type: 'text' },
        { key: 'text', label: 'الشرح', type: 'textarea' },
      ],
    },
    defaults: () =>
      values(
        'home_journey',
        { title: (d) => d.home.journey.title, subtitle: (d) => d.home.journey.description },
        { items: zipItems(ar.home.journey.steps, en.home.journey.steps, ['title', 'text']) },
      ),
  },
  heading('home_reviews', 'home', 'آراء المرضى (السلايدر)', (d) => d.home.reviews, ['نص زر "عرض الكل"', (d) => d.common.viewAllReviews]),
  heading('home_videos', 'home', 'الفيديوهات المميزة', (d) => d.home.videos, ['نص زر "عرض الكل"', (d) => d.common.viewAllVideos]),
  heading('home_articles', 'home', 'المقالات', (d) => d.home.articles, ['نص زر "عرض الكل"', (d) => d.common.viewAllArticles]),
  heading('home_faq', 'home', 'الأسئلة الشائعة', (d) => d.home.faq, ['نص رابط "المزيد من الأسئلة"', (d) => d.home.faq.more]),
  cta('home', (d) => d.home.cta),

  // About
  hero('about', bookConsultation, ourServices),
  {
    key: 'about_doctor_word',
    page: 'about',
    label: 'كلمة من الدكتور',
    fields: {
      title: { label: 'العنوان' },
      body: { label: 'الرسالة', multiline: true, hint: 'اترك سطرًا فارغًا بين كل فقرة والتي بعدها. الفقرة الأولى تظهر بخط أكبر.' },
    },
    extras: [
      { key: 'signature_name', label: 'الاسم في التوقيع' },
      { key: 'signature_title', label: 'المسمى تحت الاسم' },
    ],
    image: { label: 'صورة الدكتور', hint: 'صورة طولية (4:5).', folder: 'portraits', builtIn: doctorPortrait.src },
    defaults: () =>
      values(
        'about_doctor_word',
        { title: (d) => d.about.word.title, body: (d) => paragraphs(d.about.word.paragraphs) },
        {
          signature_name_ar: ar.about.word.signatureName,
          signature_name_en: en.about.word.signatureName,
          signature_title_ar: ar.about.word.signatureTitle,
          signature_title_en: en.about.word.signatureTitle,
        },
      ),
  },
  {
    key: 'about_career_points',
    page: 'about',
    label: 'المسيرة الأكاديمية والمهنية',
    fields: { title: { label: 'العنوان' }, subtitle: { label: 'الوصف', multiline: true } },
    items: {
      label: 'المحطات',
      itemLabel: 'محطة',
      fields: [
        { key: 'badge', label: 'الشارة (سنة / مكان)', type: 'text' },
        { key: 'title', label: 'العنوان', type: 'text' },
        { key: 'place', label: 'الجهة', type: 'text' },
        { key: 'description', label: 'الشرح', type: 'textarea' },
        { key: 'icon', label: 'الأيقونة', type: 'icon' },
      ],
    },
    defaults: () =>
      values(
        'about_career_points',
        { title: (d) => d.about.timeline.title, subtitle: (d) => d.about.timeline.description },
        {
          items: timeline.map((item) => ({
            badge_ar: item.badge.ar,
            badge_en: item.badge.en,
            title_ar: item.title.ar,
            title_en: item.title.en,
            place_ar: item.place.ar,
            place_en: item.place.en,
            description_ar: item.description.ar,
            description_en: item.description.en,
            icon: item.icon,
          })),
        },
      ),
  },
  {
    key: 'about_promo',
    page: 'about',
    label: 'الفيديو التعريفي بعرض الشاشة',
    fields: { title: { label: 'العنوان' } },
    video: { label: 'الفيديو (أفقي 16:9)', orientation: 'horizontal', builtInThumbnail: promoVideo.thumbnail },
    defaults: () => values('about_promo', { title: (d) => d.about.promo.title }),
  },
  heading('about_expertise', 'about', 'مجالات التخصص', (d) => d.about.expertise, ['نص الزر', (d) => d.about.expertise.cta]),
  {
    key: 'about_certifications',
    page: 'about',
    label: 'الشهادات والاعتمادات',
    fields: { title: { label: 'العنوان' }, subtitle: { label: 'الوصف', multiline: true } },
    items: {
      label: 'الشهادات',
      itemLabel: 'شهادة',
      hint: 'الترتيب هنا هو ترتيب ظهورها في الموقع. صورة الشهادة اختيارية — بدونها يظهر الكارد بالأيقونة، ومعها يقدر الزائر يضغط عليها ويشوفها كاملة.',
      fields: [
        {
          key: 'image',
          label: 'صورة الشهادة (سكان)',
          type: 'image',
          image: { folder: 'certificates', aspect: '3/4', hint: 'صورة طولية واضحة للشهادة كاملة، مستقيمة ومقصوصة على حدود الورقة.' },
        },
        { key: 'title', label: 'اسم الشهادة / العضوية', type: 'text' },
        { key: 'issuer', label: 'الجهة المانحة', type: 'text' },
        { key: 'badge', label: 'الشارة (سنة / مدينة / دولة)', type: 'text' },
        { key: 'icon', label: 'الأيقونة (تظهر لو مفيش صورة)', type: 'icon' },
      ],
    },
    defaults: () =>
      values(
        'about_certifications',
        { title: (d) => d.about.certifications.title, subtitle: (d) => d.about.certifications.description },
        {
          items: certifications.map((c) => ({
            title_ar: c.title.ar,
            title_en: c.title.en,
            issuer_ar: c.issuer.ar,
            issuer_en: c.issuer.en,
            badge_ar: c.badge.ar,
            badge_en: c.badge.en,
            icon: c.icon,
            image: c.image ?? '',
          })),
        },
      ),
  },
  heading('about_achievements', 'about', 'الإنجازات والأرقام', (d) => d.about.achievements),
  cta('about', (d) => d.about.cta),

  // Services
  hero('services', bookConsultation, (d) => d.services.grid.jump),
  heading('services_grid', 'services', 'شبكة الأقسام', (d) => d.services.grid),
  {
    key: 'services_devices',
    page: 'services',
    label: 'الأجهزة والتقنيات (كاردات + نافذة منبثقة)',
    description: 'تظهر فوق قسم "كيف نحدد العلاج المناسب". كل جهاز كارد صغير؛ عند الضغط عليه تفتح نافذة بالتفاصيل. أضف أو احذف أو رتّب كما تشاء.',
    fields: { title: { label: 'العنوان' }, subtitle: { label: 'الوصف', multiline: true } },
    items: {
      label: 'الأجهزة',
      itemLabel: 'جهاز',
      hint: 'الموقع يعرض 4 كاردات في الصف. الصورة اختيارية — بدونها تظهر أيقونة بدلًا منها.',
      fields: [
        { key: 'image', label: 'صورة الجهاز', type: 'image', image: { folder: 'devices', aspect: '4/3', hint: 'يُفضّل صورة أفقية 4:3 بخلفية نظيفة.' } },
        { key: 'title', label: 'اسم الجهاز', type: 'text' },
        { key: 'text', label: 'وصف مختصر (يظهر على الكارد)', type: 'textarea' },
        { key: 'details', label: 'الشرح الكامل (يظهر في النافذة المنبثقة)', type: 'textarea' },
      ],
    },
    defaults: () =>
      values(
        'services_devices',
        { title: (d) => d.services.devices.title, subtitle: (d) => d.services.devices.description },
        { items: zipItems(ar.services.devices.items, en.services.devices.items, ['title', 'text', 'details'], { image: () => '' }) },
      ),
  },
  {
    key: 'services_methodology',
    page: 'services',
    label: 'كيف نحدد العلاج المناسب',
    fields: { title: { label: 'العنوان' }, subtitle: { label: 'الوصف', multiline: true } },
    items: {
      label: 'الخطوات',
      itemLabel: 'خطوة',
      fields: [
        { key: 'title', label: 'العنوان', type: 'text' },
        { key: 'text', label: 'الشرح', type: 'textarea' },
        { key: 'points', label: 'النقاط (سطر لكل نقطة)', type: 'lines' },
      ],
    },
    defaults: () =>
      values(
        'services_methodology',
        { title: (d) => d.services.method.title, subtitle: (d) => d.services.method.description },
        {
          items: ar.services.method.steps.map((step, i) => {
            const e = en.services.method.steps[i]!;
            return {
              title_ar: step.title,
              title_en: e.title,
              text_ar: step.text,
              text_en: e.text,
              points_ar: lines(step.points),
              points_en: lines(e.points),
            };
          }),
        },
      ),
  },
  heading('services_faq', 'services', 'الأسئلة الشائعة', (d) => d.services.faq),
  cta('services', (d) => d.services.cta),

  // Reviews
  hero('reviews', bookConsultation, ourServices),
  heading('reviews_grid', 'reviews', 'شبكة الآراء', (d) => d.reviews.grid),
  cta('reviews', (d) => d.reviews.cta),

  // Videos
  hero('videos', bookConsultation, ourServices),
  heading('videos_grid', 'videos', 'مكتبة الفيديوهات', (d) => d.videos.grid),
  cta('videos', (d) => d.videos.cta),

  // Articles
  hero('articles', bookConsultation, ourServices),
  heading('articles_grid', 'articles', 'شبكة المقالات', (d) => d.articles.grid),
  cta('articles', (d) => d.articles.cta),

  // Contact
  hero('contact', (d) => d.common.bookNow, (d) => d.common.whatsapp),
  heading('contact_form', 'contact', 'نموذج الحجز', (d) => d.contact.form),
  heading('contact_info', 'contact', 'العيادات والخريطة', (d) => d.contact.info),
  cta('contact', (d) => d.contact.cta),
];

export function sectionsOf(page: PageKey): SectionDef[] {
  return SECTIONS.filter((s) => s.page === page);
}

export function sectionDef(key: string): SectionDef | undefined {
  return SECTIONS.find((s) => s.key === key);
}

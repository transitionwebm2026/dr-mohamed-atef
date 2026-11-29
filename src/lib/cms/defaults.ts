import { ar } from '@/dictionaries/ar';
import { en } from '@/dictionaries/en';
import { siteConfig } from '@/config/site';
import { articles, featuredArticle } from '@/data/articles';
import { clinics, mapEmbedUrl } from '@/data/clinics';
import { homeStats } from '@/data/doctor';
import { homeFaqs, serviceFaqs } from '@/data/faqs';
import { reviews } from '@/data/reviews';
import { departments, featuredSurgeries } from '@/data/services';
import { shortVideos } from '@/data/videos';
import { navOrder, routes } from '@/lib/routes';
import type { GlobalsRow, RowInput } from '@/lib/supabase/types';
import { SECTIONS, type SectionValues } from './sections';
import { serializeArticleBody } from './views';

/**
 * The website's built-in content as rows for every CMS table.
 * Used once by "استيراد المحتوى الحالي" in the dashboard so the doctor starts from the
 * current website instead of empty tables (images keep pointing at the site's own /images/…).
 */

const uuid = () => crypto.randomUUID();

export function defaultGlobals(): Omit<GlobalsRow, 'created_at' | 'updated_at'> {
  const stat = (id: string) => homeStats.find((s) => s.id === id);
  return {
    id: 1,
    site_name_ar: ar.meta.siteName,
    site_name_en: en.meta.siteName,
    site_tagline_ar: ar.nav.logoTagline,
    site_tagline_en: en.nav.logoTagline,
    logo_light_url: '/images/brand/logo-mark.webp',
    logo_dark_url: '/images/brand/logo-full.webp',
    navbar_cta_text_ar: ar.nav.book,
    navbar_cta_text_en: en.nav.book,
    navbar_cta_link: `${routes.contact}#booking`,
    footer_bio_ar: ar.footer.tagline,
    footer_bio_en: en.footer.tagline,
    copyright_ar: ar.footer.rights,
    copyright_en: en.footer.rights,
    footer_disclaimer_ar: ar.footer.disclaimer,
    footer_disclaimer_en: en.footer.disclaimer,
    primary_phone: siteConfig.phone.display,
    secondary_phone: '',
    whatsapp_number: siteConfig.whatsapp,
    whatsapp_default_msg_ar: ar.floating.whatsappGreeting,
    whatsapp_default_msg_en: en.floating.whatsappGreeting,
    email: siteConfig.email,
    clinics: clinics.map((c) => ({
      name_ar: c.name.ar,
      name_en: c.name.en,
      address_ar: c.address.ar,
      address_en: c.address.en,
      working_hours_ar: c.hours.ar,
      working_hours_en: c.hours.en,
      map_embed_url: mapEmbedUrl(c.mapQuery, 'ar').replace('&hl=ar', ''),
      directions_url: '',
      phone: '',
    })),
    facebook_url: siteConfig.social.facebook,
    instagram_url: siteConfig.social.instagram,
    youtube_url: siteConfig.social.youtube,
    tiktok_url: siteConfig.social.tiktok,
    linkedin_url: siteConfig.social.linkedin,
    stat_1_value: stat('patients')?.value ?? 0,
    stat_1_label_ar: stat('patients')?.label.ar ?? '',
    stat_1_label_en: stat('patients')?.label.en ?? '',
    stat_2_value: stat('surgeries')?.value ?? 0,
    stat_2_label_ar: stat('surgeries')?.label.ar ?? '',
    stat_2_label_en: stat('surgeries')?.label.en ?? '',
    stat_3_value: stat('years')?.value ?? 0,
    stat_3_label_ar: stat('years')?.label.ar ?? '',
    stat_3_label_en: stat('years')?.label.en ?? '',
  };
}

export function defaultNavigation(): RowInput<'site_navigation'>[] {
  const pages = (location: 'navbar' | 'footer_quick') =>
    navOrder.map((key, i) => ({ location, label_ar: ar.nav[key], label_en: en.nav[key], href: routes[key], is_visible: true, sort_order: i }));
  return [
    ...pages('navbar'),
    ...pages('footer_quick'),
    ...departments.map((d, i) => ({
      location: 'footer_services' as const,
      label_ar: d.title.ar,
      label_en: d.title.en,
      href: `${routes.services}#${d.id}`,
      is_visible: true,
      sort_order: i,
    })),
  ];
}

export function defaultSections(): SectionValues[] {
  return SECTIONS.map((s) => s.defaults());
}

/** Built-in featured panels → which service row gets "عرض في الرئيسية". */
const FEATURED_ROWS: Record<string, string> = {
  'laser-hemorrhoids': 'laser-hemorrhoids',
  laparoscopy: 'laparoscopic-cholecystectomy',
  'breast-conserving': 'breast-conserving-surgery',
};

export function defaultServices(): RowInput<'services'>[] {
  const featured = new Set(featuredSurgeries.map((f) => FEATURED_ROWS[f.id] ?? f.id));
  const rows: RowInput<'services'>[] = [];
  departments.forEach((d, di) => {
    const deptId = uuid();
    rows.push({
      id: deptId,
      parent_id: null,
      slug: d.id,
      title_ar: d.title.ar,
      title_en: d.title.en,
      short_desc_ar: d.short.ar,
      short_desc_en: d.short.en,
      full_desc_ar: d.description.ar,
      full_desc_en: d.description.en,
      image_url: d.image,
      extra_json: { icon: d.icon, highlights_ar: d.highlights.ar, highlights_en: d.highlights.en, tags_ar: d.tags.ar, tags_en: d.tags.en },
      is_featured_home: false,
      sort_order: di,
    });
    d.groups.forEach((g, gi) => {
      const groupId = uuid();
      rows.push({
        id: groupId,
        parent_id: deptId,
        slug: g.id,
        title_ar: g.title.ar,
        title_en: g.title.en,
        short_desc_ar: '',
        short_desc_en: '',
        full_desc_ar: '',
        full_desc_en: '',
        image_url: g.image,
        extra_json: {},
        is_featured_home: false,
        sort_order: gi,
      });
      g.procedures.forEach((p, pi) => {
        rows.push({
          id: uuid(),
          parent_id: groupId,
          slug: p.id,
          title_ar: p.title.ar,
          title_en: p.title.en,
          short_desc_ar: p.description.ar,
          short_desc_en: p.description.en,
          full_desc_ar: '',
          full_desc_en: '',
          // The first procedure shows the sub-specialty photo (empty = inherit), like the site does today
          image_url: pi === 0 ? '' : (p.image ?? `/images/procedures/${p.id}.webp`),
          extra_json: { stay_ar: p.stay.ar, stay_en: p.stay.en, recovery_ar: p.recovery.ar, recovery_en: p.recovery.en },
          is_featured_home: featured.has(p.id),
          sort_order: pi,
        });
      });
    });
  });
  return rows;
}

export function defaultVideos(): RowInput<'videos'>[] {
  return shortVideos.map((v, i) => ({
    title_ar: v.title.ar,
    title_en: v.title.en,
    topic_ar: v.topic.ar,
    topic_en: v.topic.en,
    video_file_url: '',
    youtube_url: v.youtubeId ? `https://www.youtube.com/watch?v=${v.youtubeId}` : '',
    thumbnail_url: v.thumbnail,
    orientation: 'vertical' as const,
    duration: v.duration,
    department: v.category ?? '',
    is_featured_home: i < 3,
    sort_order: i,
  }));
}

export function defaultArticles(): RowInput<'articles'>[] {
  return articles.map((a) => ({
    slug: a.slug,
    department: a.category,
    category_ar: '',
    category_en: '',
    title_ar: a.title.ar,
    title_en: a.title.en,
    excerpt_ar: a.excerpt.ar,
    excerpt_en: a.excerpt.en,
    content_ar: serializeArticleBody(a.body.ar),
    content_en: serializeArticleBody(a.body.en),
    takeaways_ar: a.takeaways.ar.join('\n'),
    takeaways_en: a.takeaways.en.join('\n'),
    cover_image_url: a.image,
    read_time: a.readTime,
    is_hero_featured: a.slug === featuredArticle.slug,
    // None pinned: the home page then shows the newest articles automatically
    is_home_featured: false,
    published_at: a.publishedAt,
  }));
}

export function defaultReviews(): RowInput<'reviews'>[] {
  return reviews.map((r, i) => ({
    patient_name_ar: r.name.ar,
    patient_name_en: r.name.en,
    procedure_ar: r.procedure.ar,
    procedure_en: r.procedure.en,
    rating: r.rating,
    review_ar: r.text.ar,
    review_en: r.text.en,
    is_featured_home: i < 6,
    sort_order: i,
  }));
}

export function defaultFaqs(): RowInput<'faqs'>[] {
  return [
    ...homeFaqs.map((f) => ({ f, home: true })),
    ...serviceFaqs.map((f) => ({ f, home: false })),
  ].map(({ f, home }, i) => ({
    question_ar: f.question.ar,
    question_en: f.question.en,
    answer_ar: f.answer.ar,
    answer_en: f.answer.en,
    show_on_home: home,
    show_on_services: !home,
    sort_order: i,
  }));
}

/** Row shapes of the tables in supabase/schema.sql (kept in sync by hand). */

export type NavLocation = 'navbar' | 'footer_quick' | 'footer_services';

interface Timestamps {
  created_at?: string;
  updated_at?: string;
}

export interface NavRow extends Timestamps {
  id: string;
  location: NavLocation;
  label_ar: string;
  label_en: string;
  href: string;
  /** Menu preview photo for this link (empty / missing = the built-in photo). */
  image_url?: string;
  is_visible: boolean;
  sort_order: number;
}

export interface ClinicJson {
  name_ar: string;
  name_en: string;
  address_ar: string;
  address_en: string;
  working_hours_ar: string;
  working_hours_en: string;
  map_embed_url: string;
  directions_url?: string;
  phone?: string;
}

export interface GlobalsRow extends Timestamps {
  id: 1;
  site_name_ar: string;
  site_name_en: string;
  site_tagline_ar: string;
  site_tagline_en: string;
  logo_light_url: string;
  logo_dark_url: string;
  navbar_cta_text_ar: string;
  navbar_cta_text_en: string;
  navbar_cta_link: string;
  footer_bio_ar: string;
  footer_bio_en: string;
  copyright_ar: string;
  copyright_en: string;
  footer_disclaimer_ar: string;
  footer_disclaimer_en: string;
  primary_phone: string;
  secondary_phone: string;
  whatsapp_number: string;
  whatsapp_default_msg_ar: string;
  whatsapp_default_msg_en: string;
  email: string;
  clinics: ClinicJson[];
  facebook_url: string;
  instagram_url: string;
  youtube_url: string;
  tiktok_url: string;
  linkedin_url: string;
  stat_1_value: number;
  stat_1_label_ar: string;
  stat_1_label_en: string;
  stat_2_value: number;
  stat_2_label_ar: string;
  stat_2_label_en: string;
  stat_3_value: number;
  stat_3_label_ar: string;
  stat_3_label_en: string;
}

/** Repeated entries of a section (pillars, steps, timeline…). Bilingual keys end in _ar / _en. */
export type SectionItem = Record<string, string | string[] | undefined>;

export interface SectionExtra {
  items?: SectionItem[];
  /** Simple bilingual list (e.g. credentials under the intro). */
  list_ar?: string[];
  list_en?: string[];
  /** Uploaded film (videos bucket) */
  video_url?: string;
  /** Alternative to an uploaded film */
  youtube_url?: string;
  video_thumbnail_url?: string;
  mobile_image_url?: string;
  [key: string]: unknown;
}

export interface SectionRow extends Timestamps {
  id: string;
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

export interface ServiceExtra {
  icon?: string;
  highlights_ar?: string[];
  highlights_en?: string[];
  tags_ar?: string[];
  tags_en?: string[];
  stay_ar?: string;
  stay_en?: string;
  recovery_ar?: string;
  recovery_en?: string;
  [key: string]: unknown;
}

export interface ServiceRow extends Timestamps {
  id: string;
  parent_id: string | null;
  slug: string;
  title_ar: string;
  title_en: string;
  short_desc_ar: string;
  short_desc_en: string;
  full_desc_ar: string;
  full_desc_en: string;
  image_url: string;
  extra_json: ServiceExtra;
  is_featured_home: boolean;
  sort_order: number;
}

export type VideoOrientation = 'vertical' | 'horizontal';

export interface VideoRow extends Timestamps {
  id: string;
  title_ar: string;
  title_en: string;
  topic_ar: string;
  topic_en: string;
  video_file_url: string;
  youtube_url: string;
  thumbnail_url: string;
  orientation: VideoOrientation;
  duration: string;
  department: string;
  is_featured_home: boolean;
  sort_order: number;
}

export interface ArticleRow extends Timestamps {
  id: string;
  slug: string;
  department: string;
  category_ar: string;
  category_en: string;
  title_ar: string;
  title_en: string;
  excerpt_ar: string;
  excerpt_en: string;
  /** Not included in the public bundle — fetched per article page. */
  content_ar?: string;
  content_en?: string;
  takeaways_ar: string;
  takeaways_en: string;
  cover_image_url: string;
  read_time: number;
  is_hero_featured: boolean;
  is_home_featured: boolean;
  published_at: string;
}

export interface ReviewRow extends Timestamps {
  id: string;
  patient_name_ar: string;
  patient_name_en: string;
  procedure_ar: string;
  procedure_en: string;
  rating: number;
  review_ar: string;
  review_en: string;
  is_featured_home: boolean;
  sort_order: number;
}

export interface FaqRow extends Timestamps {
  id: string;
  question_ar: string;
  question_en: string;
  answer_ar: string;
  answer_en: string;
  show_on_home: boolean;
  show_on_services: boolean;
  sort_order: number;
}

export interface Tables {
  site_navigation: NavRow;
  site_globals: GlobalsRow;
  page_sections: SectionRow;
  services: ServiceRow;
  videos: VideoRow;
  articles: ArticleRow;
  reviews: ReviewRow;
  faqs: FaqRow;
}

export type TableName = keyof Tables;

/** Values accepted on insert/update (server fills ids and timestamps). */
export type RowInput<T extends TableName> = Partial<Omit<Tables[T], 'created_at' | 'updated_at'>>;

/** What `public.cms_bundle()` returns — every public table in one request. */
export interface CmsBundle {
  globals: GlobalsRow | null;
  navigation: NavRow[];
  sections: SectionRow[];
  services: ServiceRow[];
  videos: VideoRow[];
  articles: ArticleRow[];
  reviews: ReviewRow[];
  faqs: FaqRow[];
}

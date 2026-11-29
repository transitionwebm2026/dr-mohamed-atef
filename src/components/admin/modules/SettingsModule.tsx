'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Building2, Eye, EyeOff, Link2, Palette, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { deleteMedia, deleteRow, describeError, getGlobals, insertRow, saveGlobals, updateRow } from '@/lib/supabase/cms';
import type { ClinicJson, GlobalsRow, NavLocation, NavRow, RowInput } from '@/lib/supabase/types';
import { PAGES } from '@/lib/cms/sections';
import { builtInNavPreview, navPreviews } from '@/lib/nav-previews';
import { safeMapEmbed } from '@/lib/cms/text';
import { cn } from '@/lib/utils';
import { useConfirm } from '../ConfirmDialog';
import { moveAndSave, useBeforeUnload, useRows } from '../data';
import { ImageUploader } from '../media/ImageUploader';
import { collectMedia, useMediaTracker } from '../media/useMediaTracker';
import { Repeater } from '../Repeater';
import { Badge, BiField, Button, Card, EmptyState, Field, IconButton, Modal, PageHeader, Select, Spinner, Tabs, TextInput, Toggle } from '../ui';

type Tab = 'links' | 'contact' | 'branding';

export function SettingsModule() {
  const [tab, setTab] = useState<Tab>('links');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'contact' || requested === 'branding' || requested === 'links') setTab(requested);
  }, []);

  return (
    <>
      <PageHeader title="الهيدر والفوتر والتواصل" description="روابط القائمة والفوتر، أرقام التواصل والعيادات والخريطة، والشعار وروابط السوشيال ميديا." />
      <div className="mb-6">
        <Tabs<Tab>
          tabs={[
            { key: 'links', label: 'روابط الهيدر والفوتر', icon: <Link2 /> },
            { key: 'contact', label: 'التواصل والعيادات', icon: <Building2 /> },
            { key: 'branding', label: 'الهوية والسوشيال', icon: <Palette /> },
          ]}
          active={tab}
          onChange={setTab}
        />
      </div>
      {tab === 'links' ? <NavigationEditor /> : <GlobalsEditor key={tab} part={tab} />}
    </>
  );
}

/* ─── Tab 1 · Navigation ──────────────────────────────────────────────── */

const LOCATIONS: { key: NavLocation; label: string; hint: string }[] = [
  { key: 'navbar', label: 'قائمة الهيدر', hint: 'الروابط داخل قائمة الموقع (زر القائمة أعلى الصفحة).' },
  { key: 'footer_quick', label: 'الفوتر · روابط سريعة', hint: 'العمود الأول في الفوتر.' },
  { key: 'footer_services', label: 'الفوتر · الأقسام', hint: 'العمود الثاني في الفوتر (روابط الأقسام).' },
];

function NavigationEditor() {
  const { rows, setRows, loading } = useRows('site_navigation', { order: [{ column: 'location' }, { column: 'sort_order' }] });
  const services = useRows('services');
  const [editing, setEditing] = useState<{ location: NavLocation; row?: NavRow } | null>(null);
  const confirm = useConfirm();

  const listOf = (location: NavLocation) => rows.filter((r) => r.location === location).sort((a, b) => a.sort_order - b.sort_order);

  const suggestions = useMemo(
    () => [
      ...PAGES.map((p) => ({ href: p.path, label: `صفحة: ${p.label}` })),
      ...services.rows.filter((s) => !s.parent_id).map((s) => ({ href: `/services/#${s.slug}`, label: `قسم: ${s.title_ar}` })),
      { href: '/contact/#booking', label: 'نموذج الحجز' },
      { href: '/services/#faq', label: 'الأسئلة الشائعة (الخدمات)' },
    ],
    [services.rows],
  );

  const move = async (location: NavLocation, row: NavRow, delta: -1 | 1) => {
    const list = listOf(location);
    const next = await moveAndSave('site_navigation', list, list.indexOf(row), delta);
    if (next) setRows((all) => all.map((r) => next.find((n) => n.id === r.id) ?? r));
  };

  const toggleVisible = async (row: NavRow) => {
    try {
      const saved = await updateRow('site_navigation', row.id, { is_visible: !row.is_visible });
      setRows((all) => all.map((r) => (r.id === saved.id ? saved : r)));
      toast.success(saved.is_visible ? 'الرابط ظاهر' : 'تم إخفاء الرابط');
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    }
  };

  const remove = async (row: NavRow) => {
    const ok = await confirm({ title: `حذف الرابط «${row.label_ar}»؟`, message: 'يمكنك إخفاؤه بدل حذفه إذا أردت إظهاره لاحقًا.' });
    if (!ok) return;
    try {
      await deleteRow('site_navigation', row.id);
      await deleteMedia(collectMedia(row));
      setRows((all) => all.filter((r) => r.id !== row.id));
      toast.success('تم الحذف بنجاح');
    } catch (error) {
      toast.error('تعذر الحذف', { description: describeError(error) });
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {LOCATIONS.map((loc) => {
        const list = listOf(loc.key);
        const withPhoto = loc.key === 'navbar';
        return (
          <Card
            key={loc.key}
            title={loc.label}
            description={loc.hint}
            className={cn(withPhoto && 'md:col-span-2')}
            actions={
              <Button size="sm" variant="secondary" icon={<Plus />} onClick={() => setEditing({ location: loc.key })}>
                رابط
              </Button>
            }
            bodyClassName="p-3 sm:p-4"
          >
            {list.length === 0 ? (
              <EmptyState title="الروابط الأصلية تظهر حاليًا" description="أضف رابطًا هنا أو استورد الروابط من لوحة الملخص." />
            ) : (
              <ul className={cn('flex flex-col gap-2', withPhoto && 'lg:grid lg:grid-cols-2')}>
                {list.map((row, i) => {
                  const photo = row.image_url || builtInNavPreview(row.href);
                  return (
                    <li
                      key={row.id}
                      className={cn('flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-stone-200 bg-white p-2 ps-3', !row.is_visible && 'bg-stone-50 opacity-60')}
                    >
                      {withPhoto ? (
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-stone-100 ring-1 ring-stone-200">
                          <img src={photo || navPreviews.home} alt="" loading="lazy" className="size-full object-cover" />
                          {row.image_url ? <span className="absolute inset-x-0 bottom-0 bg-gold py-px text-center text-[0.55rem] font-extrabold text-ink">مخصّصة</span> : null}
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1 basis-32">
                        <span className="block truncate text-sm font-bold text-ink">{row.label_ar}</span>
                        <span className="block truncate text-end text-[0.7rem] text-stone-400" dir="ltr">
                          {row.href}
                        </span>
                      </span>
                      <span className="ms-auto flex shrink-0 items-center">
                        <IconButton label={row.is_visible ? 'إخفاء' : 'إظهار'} icon={row.is_visible ? <Eye /> : <EyeOff />} onClick={() => void toggleVisible(row)} />
                        <IconButton label="لأعلى" icon={<ArrowUp />} disabled={i === 0} onClick={() => void move(loc.key, row, -1)} />
                        <IconButton label="لأسفل" icon={<ArrowDown />} disabled={i === list.length - 1} onClick={() => void move(loc.key, row, 1)} />
                        <IconButton label="تعديل" icon={<Pencil />} onClick={() => setEditing({ location: loc.key, row })} />
                        <IconButton label="حذف" icon={<Trash2 />} tone="danger" onClick={() => void remove(row)} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        );
      })}

      {editing ? (
        <LinkForm
          location={editing.location}
          row={editing.row}
          nextOrder={listOf(editing.location).length}
          suggestions={suggestions}
          onClose={() => setEditing(null)}
          onSaved={(row) => {
            setRows((all) => (all.some((r) => r.id === row.id) ? all.map((r) => (r.id === row.id ? row : r)) : [...all, row]));
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}

function LinkForm({
  location,
  row,
  nextOrder,
  suggestions,
  onClose,
  onSaved,
}: {
  location: NavLocation;
  row?: NavRow;
  nextOrder: number;
  suggestions: { href: string; label: string }[];
  onClose: () => void;
  onSaved: (row: NavRow) => void;
}) {
  const [draft, setDraft] = useState<RowInput<'site_navigation'>>(() => row ?? { location, label_ar: '', label_en: '', href: '/', is_visible: true });
  const [saving, setSaving] = useState(false);
  const tracker = useMediaTracker();
  const set = (patch: Partial<RowInput<'site_navigation'>>) => setDraft((d) => ({ ...d, ...patch }));

  const close = () => {
    void tracker.discard();
    onClose();
  };

  const save = async () => {
    if (!draft.label_ar?.trim()) return toast.error('اكتب نص الرابط بالعربية.');
    const href = (draft.href ?? '').trim();
    if (!href || !/^(\/|#|https?:\/\/|mailto:|tel:)/i.test(href)) return toast.error('الرابط يجب أن يبدأ بـ / (صفحة في الموقع) أو https:// (موقع خارجي).');
    setSaving(true);
    try {
      const { id: _id, created_at: _c, updated_at: _u, ...values } = { ...draft, href } as NavRow;
      const saved = row ? await updateRow('site_navigation', row.id, values) : await insertRow('site_navigation', { ...values, sort_order: nextOrder });
      await tracker.commit();
      toast.success('تم الحفظ بنجاح');
      onSaved(saved);
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={close}
      title={row ? 'تعديل الرابط' : 'رابط جديد'}
      description={LOCATIONS.find((l) => l.key === location)?.label}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            إلغاء
          </Button>
          <Button onClick={() => void save()} loading={saving} icon={<Save />}>
            حفظ
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <BiField label="نص الرابط" name="label" draft={draft as Record<string, unknown>} onChange={set} required />
        <Field label="اختر صفحة من الموقع">
          <Select value={suggestions.some((s) => s.href === draft.href) ? draft.href : ''} onChange={(e) => e.target.value && set({ href: e.target.value })}>
            <option value="">— رابط مخصص —</option>
            {suggestions.map((s) => (
              <option key={s.href} value={s.href}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="الرابط" hint="صفحات الموقع تبدأ بـ / بدون /ar أو /en (تُضاف تلقائيًا حسب اللغة). الروابط الخارجية تبدأ بـ https://">
          <TextInput dir="ltr" value={draft.href ?? ''} onChange={(e) => set({ href: e.target.value })} placeholder="/about/" />
        </Field>
        {location === 'navbar' ? (
          <ImageUploader
            label="صورة الرابط في القائمة"
            hint="تظهر داخل القوس الكبير عند تمرير الماوس على هذا الرابط في قائمة الموقع. لو تركتها فارغة تظهر الصورة الأصلية للصفحة. المقاس المناسب 4:5 (طولي)."
            value={draft.image_url ?? ''}
            onChange={(url) => set({ image_url: url })}
            builtIn={builtInNavPreview(draft.href?.trim()) ?? navPreviews.home}
            folder="menu"
            aspect="4/5"
            tracker={tracker}
            className="max-w-xs"
          />
        ) : null}
        <Toggle checked={Boolean(draft.is_visible)} onChange={(v) => set({ is_visible: v })} label="ظاهر على الموقع" />
      </div>
    </Modal>
  );
}

/* ─── Tabs 2 & 3 · site_globals ───────────────────────────────────────── */

type Draft = Record<string, unknown>;

const CONTACT_KEYS = ['primary_phone', 'secondary_phone', 'whatsapp_number', 'whatsapp_default_msg_ar', 'whatsapp_default_msg_en', 'email', 'clinics'] as const;
const BRANDING_KEYS = [
  'site_name_ar',
  'site_name_en',
  'site_tagline_ar',
  'site_tagline_en',
  'logo_light_url',
  'logo_dark_url',
  'navbar_cta_text_ar',
  'navbar_cta_text_en',
  'navbar_cta_link',
  'footer_bio_ar',
  'footer_bio_en',
  'copyright_ar',
  'copyright_en',
  'footer_disclaimer_ar',
  'footer_disclaimer_en',
  'facebook_url',
  'instagram_url',
  'youtube_url',
  'tiktok_url',
  'linkedin_url',
] as const;

const SOCIALS: { key: string; label: string; placeholder: string }[] = [
  { key: 'facebook_url', label: 'فيسبوك', placeholder: 'https://www.facebook.com/…' },
  { key: 'instagram_url', label: 'إنستغرام', placeholder: 'https://www.instagram.com/…' },
  { key: 'youtube_url', label: 'يوتيوب', placeholder: 'https://www.youtube.com/@…' },
  { key: 'tiktok_url', label: 'تيك توك', placeholder: 'https://www.tiktok.com/@…' },
  { key: 'linkedin_url', label: 'لينكدإن', placeholder: 'https://www.linkedin.com/in/…' },
];

const emptyClinic = (): ClinicJson => ({
  name_ar: '',
  name_en: '',
  address_ar: '',
  address_en: '',
  working_hours_ar: '',
  working_hours_en: '',
  map_embed_url: '',
  directions_url: '',
  phone: '',
});

function GlobalsEditor({ part }: { part: 'contact' | 'branding' }) {
  const [saved, setSaved] = useState<GlobalsRow | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [initial, setInitial] = useState<string>('');
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const tracker = useMediaTracker();
  const keys: readonly string[] = part === 'contact' ? CONTACT_KEYS : BRANDING_KEYS;

  useEffect(() => {
    void (async () => {
      try {
        let g = await getGlobals();
        if (!g) {
          const { defaultGlobals } = await import('@/lib/cms/defaults');
          g = defaultGlobals() as GlobalsRow;
          setIsNew(true);
        }
        setSaved(g);
        const d = g as unknown as Draft;
        setDraft(d);
        setInitial(JSON.stringify(d));
      } catch (error) {
        toast.error('تعذر تحميل الإعدادات', { description: describeError(error) });
      }
    })();
  }, []);

  const dirty = draft !== null && JSON.stringify(draft) !== initial;
  useBeforeUnload(dirty);

  if (!draft || !saved) return <Spinner />;

  const set = (patch: Draft) => setDraft((d) => ({ ...d!, ...patch }));
  const text = (key: string) => String(draft[key] ?? '');

  const save = async () => {
    const whatsapp = text('whatsapp_number').replace(/\D/g, '');
    if (part === 'contact') {
      if (whatsapp && whatsapp.startsWith('0')) return toast.error('رقم واتساب بالصيغة الدولية بدون 0 في البداية، مثل: 201012345678');
      const badMap = (draft.clinics as ClinicJson[]).find((c) => c.map_embed_url.trim() && !safeMapEmbed(c.map_embed_url));
      if (badMap) return toast.error(`رابط خريطة «${badMap.name_ar || 'العيادة'}» غير صالح — انسخه من Google Maps ← مشاركة ← تضمين خريطة.`);
    }
    setSaving(true);
    try {
      const patch: Partial<GlobalsRow> = Object.fromEntries(keys.map((k) => [k, draft[k]]));
      if (part === 'contact') {
        patch.whatsapp_number = whatsapp;
        patch.clinics = (draft.clinics as ClinicJson[]).map((c) => ({ ...c, map_embed_url: safeMapEmbed(c.map_embed_url) ?? '' }));
      }
      const row = await saveGlobals(isNew ? { ...(saved as Partial<GlobalsRow>), ...patch } : patch);
      await tracker.commit();
      setIsNew(false);
      setSaved(row);
      setDraft(row as unknown as Draft);
      setInitial(JSON.stringify(row));
      toast.success('تم الحفظ بنجاح');
    } catch (error) {
      toast.error('تعذر الحفظ', { description: describeError(error) });
    } finally {
      setSaving(false);
    }
  };

  const saveBar = (
    <div className="sticky bottom-4 z-10 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-card backdrop-blur">
      <span className="text-xs font-bold text-stone-500">{dirty ? <Badge tone="gold">تعديلات غير محفوظة</Badge> : 'كل التعديلات محفوظة'}</span>
      <Button onClick={() => void save()} loading={saving} disabled={!dirty && !isNew} icon={<Save />}>
        حفظ
      </Button>
    </div>
  );

  if (part === 'contact') {
    const clinics = (draft.clinics as ClinicJson[]) ?? [];
    return (
      <>
        <div className="grid gap-6">
          <Card title="أرقام التواصل" description="تظهر في الهيدر والفوتر والبانر وأزرار الاتصال العائمة.">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="رقم الهاتف الأساسي" hint="بالشكل الذي يظهر للزائر، مثل: 010 2122 8989">
                <TextInput dir="ltr" inputMode="tel" value={text('primary_phone')} onChange={(e) => set({ primary_phone: e.target.value })} />
              </Field>
              <Field label="رقم هاتف إضافي (اختياري)">
                <TextInput dir="ltr" inputMode="tel" value={text('secondary_phone')} onChange={(e) => set({ secondary_phone: e.target.value })} />
              </Field>
              <Field label="رقم واتساب" hint="بالصيغة الدولية — أرقام فقط بدون + أو 0 في البداية، مثل: 201021228989">
                <TextInput dir="ltr" inputMode="numeric" value={text('whatsapp_number')} onChange={(e) => set({ whatsapp_number: e.target.value })} />
              </Field>
              <Field label="البريد الإلكتروني (اختياري)" hint="اتركه فارغًا لإخفائه من الموقع.">
                <TextInput dir="ltr" type="email" value={text('email')} onChange={(e) => set({ email: e.target.value })} />
              </Field>
            </div>
            <div className="mt-5">
              <BiField label="رسالة واتساب الافتراضية" name="whatsapp_default_msg" draft={draft} onChange={set} multiline rows={2} hint="تُكتب تلقائيًا عندما يضغط الزائر على أي زر واتساب." />
            </div>
          </Card>

          <Card title="العيادات والفروع" description="تظهر في صفحة التواصل (مع الخريطة) وفي الفوتر ونموذج الحجز.">
            <Repeater<ClinicJson>
              items={clinics}
              onChange={(next) => set({ clinics: next })}
              itemLabel="عيادة"
              createItem={emptyClinic}
              summary={(c) => c.name_ar}
              renderItem={(clinic, update) => (
                <>
                  <BiField label="اسم العيادة" name="name" draft={clinic as unknown as Draft} onChange={(p) => update(p as Partial<ClinicJson>)} />
                  <BiField label="العنوان" name="address" draft={clinic as unknown as Draft} onChange={(p) => update(p as Partial<ClinicJson>)} multiline rows={2} />
                  <BiField label="مواعيد العمل" name="working_hours" draft={clinic as unknown as Draft} onChange={(p) => update(p as Partial<ClinicJson>)} />
                  <Field
                    label="رابط خريطة Google (Embed)"
                    hint="من Google Maps: مشاركة ← تضمين خريطة ← انسخ الكود والصقه هنا (يُقبل كود iframe كاملًا أو الرابط فقط). اتركه فارغًا لعرض الخريطة من العنوان."
                  >
                    <TextInput dir="ltr" value={clinic.map_embed_url} onChange={(e) => update({ map_embed_url: e.target.value })} placeholder="https://www.google.com/maps/embed?pb=…" />
                  </Field>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="رابط الاتجاهات (اختياري)" hint="رابط مشاركة الموقع من Google Maps.">
                      <TextInput dir="ltr" value={clinic.directions_url ?? ''} onChange={(e) => update({ directions_url: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
                    </Field>
                    <Field label="هاتف العيادة (اختياري)" hint="إن تُرك فارغًا يُستخدم الرقم الأساسي.">
                      <TextInput dir="ltr" inputMode="tel" value={clinic.phone ?? ''} onChange={(e) => update({ phone: e.target.value })} />
                    </Field>
                  </div>
                </>
              )}
            />
          </Card>
        </div>
        {saveBar}
      </>
    );
  }

  return (
    <>
      <div className="grid gap-6">
        <Card title="الاسم والشعار" description="يظهر في الهيدر (الشعار + الاسم + المسمى) والفوتر (الشعار الكامل).">
          <div className="grid gap-6">
            <BiField label="اسم الموقع / الدكتور" name="site_name" draft={draft} onChange={set} />
            <BiField label="المسمى تحت الاسم في الهيدر" name="site_tagline" draft={draft} onChange={set} />
            <div className="grid gap-6 md:grid-cols-2">
              <ImageUploader
                label="شعار الهيدر (الرمز)"
                hint="PNG بخلفية شفافة يفضّل — يظهر بجوار الاسم أعلى الموقع."
                value={text('logo_light_url')}
                onChange={(url) => set({ logo_light_url: url })}
                builtIn="/images/brand/logo-mark.webp"
                folder="branding"
                aspect="1/1"
                contain
                tracker={tracker}
                className="max-w-xs"
              />
              <div className="max-w-sm rounded-2xl bg-ink p-3">
                <ImageUploader
                  label={<span className="text-white">شعار الفوتر (كامل)</span>}
                  hint="يظهر على خلفية داكنة في الفوتر."
                  value={text('logo_dark_url')}
                  onChange={(url) => set({ logo_dark_url: url })}
                  builtIn="/images/brand/logo-full.webp"
                  folder="branding"
                  aspect="4/3"
                  contain
                  tracker={tracker}
                />
              </div>
            </div>
          </div>
        </Card>

        <Card title="زر الحجز في الهيدر">
          <div className="grid gap-5">
            <BiField label="نص الزر" name="navbar_cta_text" draft={draft} onChange={set} />
            <Field label="رابط الزر" hint="صفحة في الموقع تبدأ بـ / مثل /contact/#booking أو رابط خارجي.">
              <TextInput dir="ltr" value={text('navbar_cta_link')} onChange={(e) => set({ navbar_cta_link: e.target.value })} />
            </Field>
          </div>
        </Card>

        <Card title="الفوتر">
          <div className="grid gap-5">
            <BiField label="نبذة الفوتر" name="footer_bio" draft={draft} onChange={set} multiline rows={3} />
            <BiField label="نص حقوق النشر" name="copyright" draft={draft} onChange={set} hint="يظهر بعد «© السنة اسم الموقع.»" />
            <BiField label="تنويه أسفل الفوتر" name="footer_disclaimer" draft={draft} onChange={set} multiline rows={2} />
          </div>
        </Card>

        <Card title="السوشيال ميديا" description="اترك أي رابط فارغًا لإخفاء أيقونته من الموقع.">
          <div className="grid gap-4 md:grid-cols-2">
            {SOCIALS.map((s) => (
              <Field key={s.key} label={s.label}>
                <TextInput dir="ltr" inputMode="url" value={text(s.key)} onChange={(e) => set({ [s.key]: e.target.value })} placeholder={s.placeholder} />
              </Field>
            ))}
          </div>
        </Card>
      </div>
      {saveBar}
    </>
  );
}

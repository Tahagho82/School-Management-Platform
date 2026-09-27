# راهنمای دیزاین سیستم دانا — تم طبیعت و آرامش
## DANA Design System Guidelines — Nature / Calm Theme

این سند مرجع فنی و راهنمای استانداردهای رابط کاربری (UI/UX) سامانه دانا است. تمامی توسعه‌دهندگان فرانت‌اند موظفند در طراحی صفحات جدید یا ویرایش کامپوننت‌های موجود از این ساختار و توکن‌ها پیروی کنند.

---

## ۱. جدول توکن‌های رنگی اصلی (Core Color Tokens)

### ۱.۱. مقیاس رنگی برند و هویت اصلی (Forest Green Brand Scale)
```css
--brand-50:  #F2F6F3; /* پس‌زمینه کارت‌های هایلایت ملایم */
--brand-100: #E1EBE4; /* چیپ‌ها، هاورهای ظریف */
--brand-200: #C5D9CC; /* خطوط مرزی نرم و بج‌های آرام */
--brand-300: #A8C0AE; /* هایلایت‌های گرافیکی و آیکون‌های ثانویه */
--brand-400: #7FA68F; /* سبز مریم‌گلی (Sage Accent) */
--brand-500: #5A8D74; /* سبز زیتونی زنده */
--brand-600: #3F765D; /* رنگ تعاملی هاور و اکشن‌های فعال */
--brand-700: #315C4A; /* رنگ اصلی برند سازمانی (Primary CTA) */
--brand-800: #254739; /* هاور دکمه‌ها و عناصر فشرده */
--brand-900: #1B342A; /* متون مهم تیره و تیترهای برند */
--brand-950: #182C23; /* پس‌زمینه سایدبار و فوتر اصلی */
```

### ۱.۲. مقیاس سطوح و بوم (Surface & Background Tokens)
```css
--nature-bg:         #F7F8F3; /* رنگ بوم و پس‌زمینه کلی صفحات */
--nature-surface:    #FAFBF7; /* سطح المان‌های شناور و هدرها */
--nature-card:       #FFFFFF; /* کارت‌های داده و ماژول‌های اصلی */
--nature-muted:      #EEF2EA; /* کپسول‌های فیلتر و جداول ثانویه */
--nature-border:     #DDE4DC; /* مرزها و خطوط مقسم */
--nature-text:       #26332C; /* رنگ متن بدنه و عناوین اصلی */
--nature-text-muted: #7C877F; /* رنگ متون کم‌اهمیت و فرعی */
```

### ۱.۳. وضعیت‌های معنایی آرام (Calm Semantic Status Palette)
| وضعیت | پس‌زمینه (Bg) | حاشیه (Border) | متن و آیکون (Text/Icon) | نام کلاس آماده |
| :--- | :--- | :--- | :--- | :--- |
| **موفقیت (Success)** | `#EAF4EE` | `#C2E2CC` | `#4F8A63` | `calm-success-*` |
| **هشدار (Warning)** | `#FDF8ED` | `#F4E3BA` | `#C89B52` | `calm-warning-*` |
| **خطر (Danger)** | `#FBF0F0` | `#F2C8C8` | `#B85C5C` | `calm-danger-*` |
| **اطلاعاتی (Info)** | `#EAF2F5` | `#C4D9E2` | `#668FA3` | `calm-info-*` |

---

## ۲. تایپوگرافی و خوانایی (Typography & RTL Standards)

* **فونت اصلی:** فونت استاندارد **Vazirmatn** (وزیرمتن) با پشتیبانی کامل از اعداد فارسی و اعشار استاندارد.
* **ارتفاع خطوط (Line Height):**
  * عناوین بزرگ (`h1`, `h2`): `leading-snug` الی `leading-tight`
  * متون توضیحی و بدنه: `leading-relaxed` (حداقل 1.625) جهت جلوگیری از تراکم حروف فارسی در خطوط طولانی.
* **کنتراست استاندارد:** متن تیره `#26332C` روی زمینه روشن `#FFFFFF` دارای نرخ کنتراست **13.5:1** بوده که بسیار فراتر از استاندارد سختگیرانه WCAG AAA (حداقل 7:1) است.

---

## ۳. الگوهای استفاده از کامپوننت‌ها (Component Usage Patterns)

### ۳.۱. دکمه‌ها (Button Component)
```tsx
import { Button } from '@/components/ui/Button';

// دکمه اقدام اصلی (Primary Action)
<Button variant="primary" size="md">
  ثبت اطلاعات تحصیلی
</Button>

// دکمه ثانویه / خنثی (Secondary Action)
<Button variant="secondary" size="md">
  انصراف و بازگشت
</Button>

// دکمه حذف و اقدامات حساس (Destructive Action)
<Button variant="destructive" size="sm">
  حذف سال تحصیلی
</Button>
```

### ۳.۲. کارت‌های آمار و شاخص‌ها (StatsCard Component)
```tsx
import { StatsCard } from '@/components/ui/StatsCard';
import { Users } from 'lucide-react';

<StatsCard
  title="دانش‌آموزان فعال"
  value="۴۸۲ نفر"
  change="+۱۲%"
  changeType="positive"
  icon={Users}
  color="brand"
/>
```

### ۳.۳. برچسب وضعیت (StatusBadge Component)
```tsx
import { StatusBadge } from '@/components/ui/StatusBadge';

<StatusBadge status="ACTIVE" size="md" />
<StatusBadge status="PENDING" size="md" />
<StatusBadge status="SUSPENDED" size="sm" />
```

### ۳.۴. فیلدهای ورودی و فیلترها (Input & FilterBar)
* فیلدهای ورودی با بوردر `#DDE4DC` و هنگام فوکوس با رینگ سبز طبیعت فعال می‌شوند:
```tsx
<Input
  label="نام دوره آموزشی"
  placeholder="مثال: کارگاه المپیاد نجوم"
/>
```

---

## ۴. سایه‌ها و عمق لایه‌ها (Elevation & Shadows)

برای حفظ آرامش بصری، از سایه‌های غلیظ مشکی اجتناب شده و سایه‌های لطیف با ته مایع خاکی/سبز استفاده می‌شود:
* `shadow-nature-xs`: سایه بسیار لطیف برای کارت‌های مینیمال (`0 1px 3px rgba(38,51,44,0.04)`)
* `shadow-nature-sm`: سایه استاتیک برای کارت‌ها و دراپ‌داون‌ها (`0 2px 6px rgba(38,51,44,0.06)`)
* `shadow-nature-md`: سایه برای المان‌های معلق و هاور (`0 6px 16px rgba(38,51,44,0.08)`)
* `shadow-nature-lg`: سایه برای مدال‌ها و دراور دید ۳۶۰ (`0 12px 32px rgba(24,44,35,0.14)`)

---

## ۵. دکترین و اصول ماندگاری (Rules of Thumb)

1. **پرهیز از رنگ‌های جیغ و تند:** هیچ‌گاه از رنگ‌های خالص 100% saturation مانند `#0000FF` یا `#FF0000` استفاده نکنید.
2. **کپسول‌های آرام:** چیپ‌ها و بج‌ها همواره دارای پس‌زمینه رنگین ملایم (tint) با مرز همرنگ هستند، نه رنگ یکدست تند.
3. **توازن بصری RTL:** فاصله آیکون‌ها، نشانگرها و برچسب‌ها با حاشیه راست هماهنگ باشد (`gap-2` تا `gap-3`).
4. **بک‌دراپ‌های مات ارگانیک:** تمام مودال‌ها و پنجره‌های پاپ‌آپ از کلاس `bg-[#14251E]/50 backdrop-blur-xs` استفاده می‌کنند.

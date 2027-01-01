# MELCA Academy Digital Portal

## مکمل پراجیکٹ پروپوزل

**ادارہ:** MELCA — Muslim English Language & Computer Academy
**پراجیکٹ:** ڈیجیٹل اکیڈمی پورٹل اور انتظامی نظام
**پلیٹ فارم:** ویب ایپلیکیشن
**تیاری کی تاریخ:** 28 دسمبر 2026

---

## 1. انتظامی خلاصہ

MELCA Academy Digital Portal ایک ویب پر مبنی نظام ہے جو اکیڈمی کی عوامی ویب سائٹ، کورسز کی معلومات، داخلہ درخواستوں، طلبہ و اساتذہ کے پورٹلز اور انتظامی کاموں کو ایک مربوط پلیٹ فارم پر لاتا ہے۔

پروجیکٹ میں React، TypeScript، Vite اور Tailwind CSS پر مبنی فرنٹ اینڈ، Node.js اور Express پر مبنی REST API، اور MongoDB Atlas کے لیے Mongoose database integration شامل ہیں۔ محفوظ اکاؤنٹ رسائی کے لیے JWT authentication، role-based authorization اور password hashing استعمال کیے گئے ہیں۔ طالب علم کے داخلے کے بعد Gmail/Nodemailer کے ذریعے عارضی login credentials بھیجنے کا workflow بھی موجود ہے۔

یہ دستاویز موجودہ repository میں موجود implementation کی وضاحت کرتی ہے۔ کسی live MongoDB، Gmail یا Vercel deployment کی کامیابی کا دعویٰ نہیں کرتی؛ production کے لیے متعلقہ environment variables اور provider-side configuration ضروری ہیں۔

---

## 2. پس منظر اور مسئلے کی وضاحت

اکیڈمی کی ویب موجودگی، داخلہ درخواستوں اور روزمرہ تعلیمی و انتظامی ریکارڈ کو الگ الگ یا دستی طریقوں سے سنبھالنا وقت طلب ہو سکتا ہے۔ طلبہ کو اپنی فیس، ٹائم ٹیبل، کورس مواد اور assignments تک واضح رسائی درکار ہوتی ہے، جبکہ اساتذہ کو صرف اپنے متعلقہ کورسز اور طلبہ کے ساتھ کام کرنا چاہیے۔

یہ پورٹل عوامی معلومات اور اندرونی اکیڈمی workflows کو ایک مرکزی نظام میں منظم کرتا ہے، اور محفوظ API کے ذریعے ان workflows کو MongoDB database سے جوڑتا ہے۔

---

## 3. پراجیکٹ کے مقاصد

1. MELCA Academy کے کورسز اور خدمات کے لیے پیشہ ورانہ، responsive ویب موجودگی فراہم کرنا۔
2. عوامی admission applications کو backend کے ذریعے وصول اور محفوظ کرنا۔
3. Admin کے لیے admissions، طلبہ، اساتذہ، حاضری، timetable اور فیس کا انتظام آسان بنانا۔
4. طلبہ کو صرف ان کے اپنے اکاؤنٹ سے متعلقہ معلومات تک رسائی دینا۔
5. اساتذہ کو ان کے assigned courses کے لیے ضروری تدریسی workflows مہیا کرنا۔
6. حساس API کارروائیوں کو JWT اور role-based authorization سے محفوظ کرنا۔
7. مستقبل میں مزید تعلیمی اور انتظامی ماڈیولز کے اضافے کے لیے قابلِ توسیع بنیاد فراہم کرنا۔

---

## 4. پراجیکٹ کا دائرۂ کار اور موجودہ خصوصیات

### 4.1 عوامی ویب سائٹ اور کورسز

- اکیڈمی کا تعارف، نمایاں معلومات اور رابطے کا صفحہ۔
- کورسز کی فہرست، زمرہ اور متنی تلاش، نصاب، دورانیہ اور فیس کی معلومات۔
- کورس کے انتخاب کے ساتھ admission درخواست شروع کرنے کی سہولت۔
- عوامی کورس فہرست frontend میں موجود course data سے دکھائی جاتی ہے؛ موجودہ backend میں الگ Course collection/model موجود نہیں۔

### 4.2 داخلہ درخواستیں اور enrollment

- عوامی فارم سے نام، ای میل، فون، کورس، شہر اور جنس جیسی درخواست کی معلومات وصول ہوتی ہیں۔
- درخواست backend کے public admission endpoint پر بھیجی جاتی ہے؛ عام visitor دوسرے applicants کی درخواستیں نہیں دیکھ سکتا۔
- Admin درخواستیں دیکھ، تلاش، status کے مطابق filter، pending، approve یا reject کر سکتا ہے۔
- منظوری کے workflow میں unique admission number کے ساتھ Student record اور منسلک User account بنائے جاتے ہیں۔
- duplicate account/record سے بچاؤ کے checks اور دستیاب MongoDB transaction support استعمال ہوتی ہے۔
- طالب علم کو عارضی credentials اس کے درج شدہ ای میل پر بھیجنے کے لیے Gmail/Nodemailer workflow موجود ہے۔
- عارضی password database میں hash ہو کر محفوظ ہوتا ہے؛ طالب علم سے پہلے login پر password تبدیل کروایا جاتا ہے۔
- اگر email delivery ناکام ہو تو enrollment برقرار رہتا ہے اور Admin کے لیے resend کا راستہ موجود ہے۔

### 4.3 Admin Dashboard اور student records

- JWT سے محفوظ Admin dashboard۔
- طالب علم کے ریکارڈ بنانا، دیکھنا، اپ ڈیٹ کرنا اور متعلقہ انتظامی actions انجام دینا۔
- تلاش اور filters کے ذریعے طلبہ کے ریکارڈ تلاش کرنا۔
- Student account اور enrollment status کی معلومات دیکھنا۔
- حاضری، timetable، admissions، teachers اور fees کے انتظامی حصے۔

### 4.4 Teacher Management اور Teacher Dashboard

- Admin teacher profile اور login account بنا اور manage کر سکتا ہے۔
- Teacher کے لیے employee ID، رابطہ، مضمون، qualification اور assigned course کی معلومات۔
- Teacher اور User account کے درمیان تعلق۔
- عارضی login credential بنانے اور Admin کو دکھانے کا workflow۔
- Teacher dashboard میں overview، My Courses، My Timetable، Course Attendance، Assignments اور Course Materials کے حصے۔
- Teacher صرف اپنے authenticated account اور assigned courses کے دائرے میں تدریسی معلومات manage کرتا ہے۔
- Course/student تعلقات موجودہ Teacher اور Student records کے course fields کے ذریعے ظاہر ہوتے ہیں؛ الگ Course model فی الحال موجود نہیں۔

### 4.5 حاضری

- Admin اور مجاز Teacher روزانہ حاضری درج اور اپ ڈیٹ کر سکتے ہیں۔
- موجودہ status اقسام: حاضر، غیر حاضر، تاخیر اور رخصت۔
- Student کے لیے اپنے اکاؤنٹ سے حاضری کا خلاصہ اور سابقہ ریکارڈ۔
- backend پر Student اور date کی بنیاد پر duplicate attendance روکنے کے لیے unique index موجود ہے۔
- اجازتیں backend middleware اور course ownership checks سے نافذ ہوتی ہیں۔

### 4.6 ٹائم ٹیبل

- Admin timetable entries بناتا، اپ ڈیٹ اور حذف کرتا ہے۔
- کورس، مضمون، Teacher، دن، اوقات اور کمرے کی معلومات شامل ہوتی ہیں۔
- Teacher اور Student اپنے مجاز/متعلقہ timetable records دیکھ سکتے ہیں۔

### 4.7 فیس اور ادائیگیاں

- Student کے ساتھ fee record منسلک کرنا، موجودہ fee record edit کرنا اور ادائیگی درج کرنا۔
- Total fee، ادا شدہ رقم، بقایا، due date، remarks اور status دکھانا۔
- رقم کی validation اور موجودہ payment history کے تحفظ کے لیے backend checks۔
- طالب علم کو نام، admission number یا email سے تلاش کرنے اور متعلقہ فیس و payment history دیکھنے کی سہولت۔
- payment transaction میں رقم، تاریخ، طریقۂ ادائیگی اور receipt reference جیسی موجودہ معلومات محفوظ ہوتی ہیں۔
- یہ module ریکارڈ رکھنے کے لیے ہے؛ live online payment gateway کی integration موجودہ scope میں شامل نہیں۔

### 4.8 Assignments

- Teacher اپنے مجاز course کے لیے assignment بناتا، ترمیم یا حذف کرتا ہے۔
- assignment میں عنوان، تفصیل، ہدایات، subject، course اور due date شامل ہیں۔
- Student اپنے لیے دستیاب assignments اور submission status دیکھتا ہے۔
- Student submission backend کے متوقع `fileUrl` field کے ذریعے درج ہوتی ہے۔
- Teacher submissions دیکھ سکتا ہے اور supported workflow کے ذریعے marks اور feedback درج کر سکتا ہے۔
- موجودہ نظام کسی paid یا cloud binary file-upload provider پر منحصر نہیں؛ URL-based resource/submission استعمال ہوتا ہے۔

### 4.9 Course Materials

- Teacher اپنے assigned course کے لیے مواد شامل، اپ ڈیٹ اور حذف کر سکتا ہے۔
- مواد میں عنوان، تفصیل، قسم، URL اور upload date شامل ہیں۔
- PDF، Notes، Video، Document اور External Link جیسی اقسام support ہوتی ہیں۔
- Student کو اپنے course سے متعلق مواد پڑھنے اور دستیاب resource URL کھولنے کی سہولت ہے۔
- حقیقی file upload/storage service الگ سے configure نہیں کی گئی؛ موجودہ integration resource URLs استعمال کرتی ہے۔

### 4.10 رابطہ اور عملہ

- رابطے اور admission رہنمائی کے لیے عوامی صفحات۔
- عملے کے تعارف اور profile کے لیے Staff section۔
- Staff کی public profile information موجودہ frontend presentation کے ذریعے دکھائی جاتی ہے۔

---

## 5. صارفین اور رسائی کے کردار

| کردار | بنیادی رسائی |
|---|---|
| **Admin** | طلبہ، اساتذہ، داخلے، فیس، attendance اور timetable کا انتظام |
| **Teacher** | اپنا dashboard، assigned courses، حاضری، timetable، assignments اور course materials |
| **Student** | اپنا profile، course، فیس، timetable، attendance، assignments اور course materials |
| **Accountant** | backend role model/API authorization میں مالی کارروائیوں کے لیے role موجود ہے؛ استعمال شدہ UI access deployment configuration اور مجاز API routes کے مطابق ہوگا |
| **Public visitor** | عوامی ویب صفحات دیکھنا اور admission application submit کرنا؛ private records نہیں دیکھ سکتا |

ہر protected درخواست پر backend JWT کی تصدیق کرتا ہے۔ کردار اور record ownership صرف frontend کے دعوے پر منحصر نہیں، بلکہ backend authorization سے نافذ ہوتے ہیں۔

---

## 6. نظام کی ساخت

```text
عوامی صارف / Admin / Teacher / Student
                 │
                 ▼
       React + TypeScript Frontend
       Vite / Tailwind CSS
                 │ HTTPS REST API
                 ▼
          Express Backend
    JWT Authentication / Authorization
                 │
                 ├── Mongoose connection reuse
                 ▼
          MongoDB Atlas

Enrollment workflow ── Nodemailer ── Gmail SMTP
```

فرنٹ اینڈ اور backend الگ deployable حصے ہیں۔ فرنٹ اینڈ API origin کو `VITE_API_URL` سے لیتا ہے۔ Backend Express app کو Vercel serverless runtime میں export کرنے اور local development میں الگ listener کے ساتھ چلانے کی ترتیب رکھتا ہے۔

---

## 7. استعمال شدہ ٹیکنالوجیز

### Frontend

- **React 19** — user interface اور component-based صفحات۔
- **TypeScript 5 / TSX** — UI logic، data models اور type definitions۔
- **Vite 7** — development server اور production build۔
- **Tailwind CSS 4** — responsive styling۔
- **Lucide React اور React Icons** — interface icons۔
- **Fetch API** — backend REST endpoints کے ساتھ رابطہ۔

### Backend

- **Node.js 22** — server runtime۔
- **Express 5** — REST API اور middleware۔
- **Mongoose 9** — MongoDB schemas اور database access۔
- **JWT (`jsonwebtoken`)** — authenticated sessions/tokens۔
- **bcryptjs** — passwords کی hashing اور comparison۔
- **Nodemailer** — Gmail SMTP کے ذریعے credential email۔
- **CORS** — configured frontend origins کی اجازت۔
- **dotenv** — local development environment configuration۔

### Database

- **MongoDB Atlas** — cloud document database کے لیے configured connection۔
- **Mongoose** — schemas، validation، references اور indexes۔

### Documentation اور configuration

- **Markdown** — project documentation اور یہ proposal۔
- **JSON** — npm، Vite اور Vercel configuration۔
- **HTML/CSS** — base page markup اور styling output۔

---

## 8. Backend API اور database ماڈلز

Backend میں موجود route groups:

| API route | بنیادی مقصد |
|---|---|
| `/api/auth` | login، current-user validation اور password workflow |
| `/api/students` | Admin student management اور authenticated Student کا اپنا record |
| `/api/teachers` | teacher management، teacher profile اور مجاز course scope |
| `/api/admissions` | public application submission اور Admin application management |
| `/api/fees` | fees، student lookup، payment records اور student fee view |
| `/api/assignments` | Teacher assignments اور Student submissions |
| `/api/attendance` | attendance entry، updates، summaries اور student self-view |
| `/api/timetable` | timetable management اور authorized views |
| `/api/course-materials` | material management اور Student course-scoped view |

MongoDB میں موجود بنیادی schemas:

- `User` — login email، hashed password، role، active state اور password-change flag۔
- `Student` — admission number، رابطہ، course، admission date اور status۔
- `Teacher` — employee ID، user relationship، subject، qualification اور assigned course۔
- `Admission` — applicant details، status، enrolled Student reference اور credential email status۔
- `Fee` — course fee، payments، due date، remaining amount اور fee status۔
- `Assignment` — Teacher، course، instructions، due date اور submissions۔
- `Attendance` — Student، date، status اور remarks۔
- `Timetable` — course، subject، Teacher، دن اور اوقات۔
- `CourseMaterial` — course resource metadata، URL اور creator۔

Database connection warm serverless instances میں reuse کرنے کے لیے cached Mongoose connection/promise استعمال کرتا ہے۔ اس سے ہر request پر نئی connection کھولنے کی ضرورت کم ہوتی ہے۔

---

## 9. سکیورٹی اور ڈیٹا تحفظ

1. Protected APIs کے لیے JWT authentication لازمی ہے۔
2. Admin، Teacher اور Student access کو role-based authorization سے محدود کیا جاتا ہے۔
3. Student کے private records اس کے اپنے authenticated account تک محدود رکھے جاتے ہیں۔
4. Teacher کارروائیاں authenticated teacher profile اور assigned course scope سے verify ہوتی ہیں۔
5. Passwords plain text میں database میں محفوظ نہیں ہوتے؛ User model save کے وقت password hash کرتا ہے۔
6. Admission enrollment کے بعد temporary password first login پر تبدیل کروایا جاتا ہے۔
7. Gmail credentials، database URI اور JWT secret environment variables میں رکھے جاتے ہیں؛ انہیں source code یا proposal میں شامل نہیں کیا جاتا۔
8. Backend CORS allowlist production frontend origin کے لیے environment configuration استعمال کرتی ہے؛ local development origins الگ allow ہوتے ہیں۔
9. API validation، duplicate checks اور database constraints غلط یا duplicate records کے خطرات کم کرتے ہیں۔
10. Student enrollment کے لیے transaction-supported MongoDB deployment درکار ہے تاکہ Student اور User records باہم consistent رہیں۔

---

## 10. اہم استعمال کے طریقۂ کار

### Public admission سے Student account تک

1. Applicant ویب سائٹ پر admission form جمع کرتا ہے۔
2. Backend درخواست validate کر کے `Admission` record محفوظ کرتا ہے۔
3. Admin درخواست کا جائزہ لے کر approve اور enroll کرتا ہے۔
4. Backend duplicate checks، unique admission number اور Student/User creation انجام دیتا ہے۔
5. کامیاب database enrollment کے بعد Gmail کے ذریعے credentials بھیجے جاتے ہیں۔
6. Student login کر کے temporary password تبدیل کرتا ہے اور اپنے مجاز portal features استعمال کرتا ہے۔

### Teacher تدریسی workflow

1. Admin Teacher profile اور account بناتا ہے اور courses assign کرتا ہے۔
2. Teacher اپنے credentials سے login کرتا ہے۔
3. Teacher اپنے assigned course کے لیے assignments اور learning resources manage کرتا ہے۔
4. Student assignment URL submit کرتا ہے؛ Teacher submission کا جائزہ لے کر marks/feedback دیتا ہے۔
5. Teacher مجاز attendance اور timetable معلومات دیکھتا یا استعمال کرتا ہے۔

### Fee workflow

1. Admin Student تلاش کر کے اس کا موجودہ fee record دیکھتا ہے۔
2. Fee مقرر یا موجودہ record update کیا جاتا ہے؛ amounts validate ہوتے ہیں۔
3. Payment درج ہونے پر history اور receipt reference محفوظ ہوتا ہے۔
4. Student اپنے account سے صرف اپنی fee summary دیکھتا ہے۔

---

## 11. Deployment اور ماحول کی ضروریات

### Frontend

- Vercel project root: repository root۔
- Build command: `npm run build`۔
- Output directory: `dist`۔
- Production میں frontend کو deployed backend origin کے لیے `VITE_API_URL` درکار ہے۔

### Backend

- Vercel project root directory: `server`۔
- Install command: `npm ci`۔
- Node.js runtime: 22.x۔
- Express app serverless handler کے طور پر export ہوتا ہے؛ local development start کے لیے `npm --prefix server run dev` استعمال کیا جا سکتا ہے۔
- Local automated tests: `npm --prefix server test`۔

### Backend environment variable names

Production deployment میں configuration کے مطابق یہ نام درکار ہو سکتے ہیں:

- `MONGO_URI`
- `JWT_SECRET`
- `FRONTEND_ORIGIN`
- `EMAIL_USER`
- `EMAIL_PASS`
- `LOGIN_URL`
- اختیاری: `JWT_EXPIRES_IN`

Frontend deployment variable:

- `VITE_API_URL`

یہ صرف variable names ہیں؛ secret values repository یا اس proposal میں شامل نہیں کیے جانے چاہئیں۔ Gmail delivery کے لیے Gmail/App Password configuration ضروری ہے۔ MongoDB transaction workflows کے لیے Atlas کا transaction-compatible cluster درکار ہے۔

---

## 12. جانچ اور معیار

پراجیکٹ کی جانچ میں درج ذیل شامل ہونی چاہیے:

- Frontend production build۔
- Backend automated tests اور JavaScript syntax checks۔
- Login، JWT، expired-session اور role access flows۔
- Admission application، approval، duplicate prevention اور email failure/retry cases۔
- Student/Teacher data ownership اور course-scope checks۔
- Fee calculations، payment history preservation اور invalid amounts۔
- Assignment submission اور resource URL validation۔
- Responsive UI اور frontend/backend CORS configuration۔

موجودہ development verification میں frontend production build کامیاب، backend automated test suite کے پانچ tests کامیاب، اور 30 backend JavaScript files کے syntax checks کامیاب رہے۔ یہ نتائج live Atlas connection، حقیقی Gmail delivery یا مکمل production deployment کی تصدیق نہیں ہیں۔

---

## 13. موجودہ حدود اور آئندہ امکانات

### موجودہ حدود

- Public course catalog کی تفصیل frontend data سے آتی ہے؛ dedicated Course database model فی الحال موجود نہیں۔
- Binary file upload کے بجائے assignments اور course materials کے لیے URL-based resources استعمال ہوتے ہیں۔
- Online card/bank payment gateway موجودہ implementation کا حصہ نہیں؛ fee/payment records انتظامی طور پر درج ہوتے ہیں۔
- Live production readiness کا انحصار درست Vercel، MongoDB Atlas، Gmail اور frontend API environment configuration پر ہے۔
- Legacy frontend data helper میں localStorage/demo data code موجود ہے؛ بنیادی authenticated student، teacher اور administration flows موجودہ backend API سے کام کرتے ہیں۔
- Live third-party service credentials کے بغیر حقیقی database/email delivery کی توثیق نہیں کی جا سکتی۔

### مستقبل میں شامل کیے جا سکنے والے کام

- Dedicated Course، batch اور enrollment models۔
- محفوظ cloud file storage اور upload scanning۔
- Payment gateway اور reconciliation۔
- Exams، results، certificates اور analytics reports۔
- Email templates، notification preferences اور delivery audit۔
- مزید automated integration tests اور deployment health monitoring۔
- Admin کے لیے detailed audit logs اور configurable permissions۔
- اضافی زبانوں اور accessibility improvements۔

یہ تجاویز آئندہ مرحلے کے امکانات ہیں؛ انہیں موجودہ feature کے طور پر نہیں دکھایا گیا۔

---

## 14. متوقع فوائد

- Applicant سے enrollment تک زیادہ واضح اور مرکزی workflow۔
- طلبہ کے لیے ذاتی معلومات، فیس، attendance، timetable اور learning resources تک منظم رسائی۔
- اساتذہ کے لیے اپنے courses کے assignments، materials اور متعلقہ تدریسی records کا dashboard۔
- Admin کے لیے اہم تعلیمی و انتظامی records ایک جگہ manage کرنے کی سہولت۔
- JWT اور role checks کے ذریعے بہتر privacy boundaries۔
- الگ فرنٹ اینڈ اور API architecture کے ذریعے مستقبل کی توسیع میں آسانی۔

---

## 15. نتیجہ

MELCA Academy Digital Portal ایک React/TypeScript frontend اور Express/Node.js backend پر مشتمل اکیڈمی مینجمنٹ پلیٹ فارم ہے۔ اس میں MongoDB Atlas کے لیے Mongoose integration، JWT-based authentication، Admin/Teacher/Student workflows، admission enrollment، fees، attendance، timetable، assignments اور course materials کے ماڈیول شامل ہیں۔

پراجیکٹ کی موجودہ ساخت مکمل ویب پورٹل کے بنیادی operational workflows فراہم کرتی ہے۔ Live production استعمال سے پہلے Vercel پر مطلوبہ environment variables، MongoDB Atlas connectivity/transaction support، Gmail SMTP اور frontend-to-backend API origin کی تصدیق ضروری ہے۔

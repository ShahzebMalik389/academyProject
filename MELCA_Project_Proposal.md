# MELCA Academy Digital Portal

## 1. پروجیکٹ کا تعارف

**MELCA – Muslim English Language & Computer Academy** ایک پیشہ ورانہ ویب پورٹل ہے جو academy کے تعارفی مواد، کورسز، داخلہ، طلبہ، اساتذہ اور مالی ریکارڈ کو ایک ڈیجیٹل پلیٹ فارم پر دستیاب کرتا ہے۔

یہ پروجیکٹ React اور TypeScript پر مبنی سادہ، جدید اور ریسپانسِو ویب ایپلیکیشن ہے۔ اس کا مقصد academy کا ڈیجیٹل پیشِ عمل، طلبہ کی سہولت اور انتظامی معلومات کو آسان بنانا ہے۔

---

## 2. پروجیکٹ کے اہداف

1. Academy کا بروفیشنل آن لائن تعارف فراہم کرنا۔
2. English اور IT کورسز کی تفصیلی معلومات دکھانا۔
3. طلبہ کے لیے آسان آن لائن داخلہ اور Student Portal فراہم کرنا۔
4. Student ID، assignments، study material اور payment status تک رسائی دینا۔
5. Management Dashboard کے ذریعے student records کا انتظام کرنا۔
6. Admissions inquiry کو Web3Forms کے ذریعے ارسال کرنا۔
7. Staff members کی معلومات اور صلاحیتیں ظاہر کرنا۔
8. Desktop اور mobile دونوں کے لیے ریسپانسِو UI فراہم کرنا۔

---

## 3. موجودہ اہم Modules

### 3.1 ہوم پیج
- Academy کا تعارف
- Hero section اور academy video
- CEO اور Coordinator کی معلومات
- English اور IT career tracks
- Academy advantages اور call-to-action buttons

### 3.2 Courses Catalog
- English اور IT کورسز کی filter اور search functionality
- Course fees، duration اور level کی معلومات
- Course syllabus کی تفصیلات
- Online enrollment form
- Enrollment کے بعد unique Student ID کا نامزد ہونا

### 3.3 Student Portal
- Student ID یا email کے ذریعے login
- Digital student card
- Enrolled course اور payment information
- Course study materials
- Assignment submission اور status
- Instructor grade کی display

### 3.4 Management Database
- Student records add، view، edit اور delete
- Student، course اور payment status search/filter
- Revenue اور pending balance summary
- CSV export functionality

### 3.5 Admissions Desk
- First name، last name، email اور phone نمبر
- Course type اور course selection
- City اور gender
- Web3Forms کے ذریعے admission inquiry ارسال کرنا

### 3.6 Staff Section
- Staff members کی تصاویر اور پروفائل
- Qualification اور designation

### 3.7 Login Security
- Management Dashboard تک access کے لیے login
- فی الحال demo-level username/password validation موجود ہے

---

## 4. استعمال شدہ Programming Languages

| زبان / Format | استعمال |
|---|---|
| **TypeScript** | React components، interfaces، types اور application logic |
| **TSX** | React components کا UI markup اور JSX syntax |
| **JavaScript** | Runtime logic، modules اور browser APIs |
| **HTML** | Base page: `index.html` |
| **CSS** | Custom styling اور Tailwind CSS integration |
| **JSON** | Package dependencies اور project configuration |
| **Markdown** | Documentation اور README |

**اہم وضاحت:**

- Frontend میں اصل programming language **TypeScript** ہے۔
- React JSX syntax کی صورت میں **TSX** فائلیں استعمال ہوتی ہیں۔
- Styling کے لیے **Tailwind CSS v4** استعمال ہوا ہے، جبکہ [src/index.css](src/index.css) میں اضافی CSS بھی موجود ہے۔
- Project میں **SQL database** استعمال نہیں ہوئی۔
- فی الحال data browser کے `localStorage` میں محفوظ ہوتا ہے۔
- Backend server موجود نہیں؛ admissions form کے لیے `Web3Forms API` استعمال ہوتی ہے۔

---

## 5. استعمال شدہ Frameworks اور Libraries

- React 19
- Vite 7
- TypeScript 5
- Tailwind CSS 4
- Lucide React
- React Icons
- React Hook Form
- clsx
- tailwind-merge
- Web3Forms
- EmailJS packages — موجود ہیں، مگر موجودہ admission submission کا principal flow Web3Forms استعمال کرتا ہے

---

## 6. System Architecture

### 6.1 Frontend
- Component-based React architecture
- Tab navigation کے ذریعے صفحات
- TypeScript interfaces سے data structure
- Tailwind utility classes اور custom CSS

### 6.2 Data Storage
- Student، assignment اور staff-related state
- Browser `localStorage`
- Application reload پر saved records locally restore ہوتی ہیں

### 6.3 External Service
- Admissions form `https://api.web3forms.com/submit` پر submit ہوتی ہے

---

## 7. Technical Requirements

### Development
- Node.js
- npm
- Modern web browser
- VS Code یا کوئی compatible editor

### Deployment
- Static frontend hosting
- Vite build command:

```bash
npm run dev
npm run build
npm run preview
```

---

## 8. Development Methodology

پروجیکٹ component-based، incremental development approach پر تیار کیا گیا ہے:

1. UI structure کا قیام
2. Reusable React components کی تشکیل
3. Course اور student data models کی تعریف
4. Search، filter اور enrollment logic کا نفاذ
5. Local data management
6. Student portal اور management dashboard
7. Contact/admission form integration
8. Responsiveness اور UI polishing
9. Production build testing

---

## 9. Testing اور Quality Checks

- Responsive layout testing
- Course search اور category filter testing
- Enrollment registration testing
- Student login/ID lookup testing
- Student add/edit/delete testing
- CSV export testing
- Web3Forms submission testing
- Navigation اور login flow testing
- Production build validation

---

## 10. موجودہ حدود

درج ذیل محدودیتیں موجودہ prototype/design میں واضح طور پر ہونا چاہیے:

1. Login production-grade authentication نہیں۔
2. Password data اور access credentials backend پر محفوظ نہیں۔
3. Student/assignment data `localStorage` میں ہے، نہ کہ centralized database میں۔
4. LocalStorage device/browser-specific ہے۔
5. Assignment file upload اصل backend storage کے ساتھ نہیں۔
6. Email/SMS notifications موجود نہیں۔
7. Role-based permissions موجود نہیں۔
8. Payment data demo-style ہے؛ کوئی live payment gateway integrated نہیں۔

---

## 11. مستقبل کی پیش رفت

- Backend API بنانے کے لیے Node.js/Express
- Database integration: MongoDB یا PostgreSQL/MySQL
- Secure authentication: JWT یا Firebase/Supabase Auth
- Cloud file storage
- Actual assignment upload
- Email، SMS یا WhatsApp notifications
- Online fee payment gateway
- Attendance management
- Exam/result management
- Role-based Admin، Instructor اور Student panels
- English/Urdu language switch
- QR-based student digital ID
- Reports اور analytics dashboard
- SEO اور production deployment

---

## 12. متوقع Outcomes

اس پورٹل سے MELCA:

- اپنی educational offerings efficiently دکھا سکے گا
- Student inquiries اور admissions کو آسان کرے گا
- Student records کو central interface پر manage کرے گا
- Course material اور assignments تک digital access دے گا
- Academy کی professional online presence بہتر کرے گا
- مستقبل میں مکمل Learning Management System میں expand کر سکے گا

---

## 13. نتیجہ

MELCA Digital Portal ایک modern, responsive اور expandable academy management frontend ہے۔ یہ موجودہ phase میں courses، admissions، student portal، staff profiles اور management database کی بنیادی functionalities فراہم کرتا ہے۔ TypeScript، React، Vite اور Tailwind CSS کے استعمال سے یہ ایک قابلِ توسیع foundation ہے جس میں مستقبل میں secure backend اور database شامل کیے جا سکتے ہیں۔

---

## Project Information

- **Project Name:** MELCA Academy Digital Portal
- **Repository:** academyProject
- **Working Directory:** `D:\Reactjs\Project`
- **Date:** 26 December 2026

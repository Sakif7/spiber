/**
 * The managing body as it shipped: what `/company/team` and the homepage show
 * until someone edits it in Company › Website › Managing body. The first visit
 * to that page copies these rows into `team_members`, and from then on the
 * database is the only source — `key` is what stops a second copy.
 *
 * Note: a "Chief Advisor" (Prof. Dr. Md. Moazzem Hossain,
 * `/moazzem-testimonial.jpg`) was hidden per request. Add a member in the admin
 * to bring them back.
 */
import type { LocalizedDoc } from "@/lib/models/_shared";

/** How a portrait sits in its card: a point in the photo (%) and a zoom. */
export type TeamPhotoFocus = { x: number; y: number; zoom: number };

/** Center top, unzoomed: how every portrait was framed before this existed. */
export const DEFAULT_PHOTO_FOCUS: TeamPhotoFocus = { x: 50, y: 0, zoom: 1 };

export type BuiltInTeamMember = {
  key: string;
  /** Full name — a proper noun, intentionally not localized. */
  name: string;
  role: LocalizedDoc;
  bio?: LocalizedDoc;
  /** Portrait under /public. */
  photo: string;
  focus?: TeamPhotoFocus;
  /** Directors appear on the homepage; everyone appears on /company/team. */
  onHome: boolean;
};

export const BUILT_IN_TEAM: BuiltInTeamMember[] = [
  {
    key: "misti",
    name: "Morsheda Parvin Misti",
    photo: "/mishti-managing-body.jpeg",
    onHome: true,
    role: { en: "Chairman", bn: "চেয়ারম্যান", ja: "会長" },
    bio: {
      en: "Chair of the board — sets SPIBER MED's long-term vision and governance across its healthcare and technology ventures.",
      bn: "পর্ষদের চেয়ার — স্বাস্থ্যসেবা ও প্রযুক্তি উদ্যোগ জুড়ে SPIBER MED-এর দীর্ঘমেয়াদি দৃষ্টিভঙ্গি ও সুশাসন নির্ধারণ করেন।",
      ja: "取締役会会長——ヘルスケアおよびテクノロジー事業全体にわたり、SPIBER MEDの長期ビジョンとガバナンスを定めます。",
    },
  },
  {
    key: "jahidul",
    name: "Dr. Md Jahidul Islam",
    photo: "/jahidul-managing-body.png",
    onHome: true,
    role: {
      en: "Managing Director",
      bn: "ব্যবস্থাপনা পরিচালক",
      ja: "代表取締役",
    },
    bio: {
      en: "Two decades of clinical leadership — championed major hospital partnerships and ICU rollouts across Bangladesh.",
      bn: "দুই দশকের ক্লিনিক্যাল নেতৃত্ব — বাংলাদেশ জুড়ে বড় হাসপাতাল অংশীদারিত্ব ও আইসিইউ স্থাপনের নেতৃত্ব দিয়েছেন।",
      ja: "20年にわたる臨床リーダーシップ——バングラデシュ全土で主要な病院パートナーシップやICU導入を牽引してきました。",
    },
  },
  {
    key: "smriti",
    name: "Mostary Morshed Smriti",
    photo: "/smriti-managing-body.png",
    onHome: true,
    role: {
      en: "Director · COO",
      bn: "পরিচালক · COO",
      ja: "取締役 · COO",
    },
    bio: {
      en: "Operations and supply-chain lead — runs SPIBER's biomedical service, parts logistics, and 24×7 field support.",
      bn: "পরিচালন ও সরবরাহ-শৃঙ্খল প্রধান — SPIBER-এর বায়োমেডিক্যাল সেবা, যন্ত্রাংশ লজিস্টিকস এবং ২৪×৭ ফিল্ড সাপোর্ট পরিচালনা করেন।",
      ja: "オペレーションとサプライチェーンの責任者——SPIBERの生体医療サービス、部品物流、24×7のフィールドサポートを統括します。",
    },
  },
  {
    key: "kanta",
    name: "Subrina Azmi Kanta",
    photo: "/kanta-managing-body.jpeg",
    onHome: true,
    role: {
      en: "Director · CMO",
      bn: "পরিচালক · CMO",
      ja: "取締役 · CMO",
    },
    bio: {
      en: "Marketing and brand — leads SPIBER's clinical-education programs and partner outreach across the region.",
      bn: "বিপণন ও ব্র্যান্ড — অঞ্চল জুড়ে SPIBER-এর ক্লিনিক্যাল-শিক্ষা কর্মসূচি ও অংশীদার সম্পৃক্ততার নেতৃত্ব দেন।",
      ja: "マーケティングとブランドの責任者——SPIBERの臨床教育プログラムや地域全体でのパートナー開拓を率います。",
    },
  },
  {
    key: "sakif",
    name: "Md Saadman Sakif",
    photo: "/sakif-managing-body.jpeg",
    onHome: true,
    role: {
      en: "Director · CTO",
      bn: "পরিচালক · CTO",
      ja: "取締役 · CTO",
    },
    bio: {
      en: "Technology lead — architects SPIBER MED's digital platform, e-commerce, and data systems across its healthcare divisions.",
      bn: "প্রযুক্তি প্রধান — স্বাস্থ্যসেবা বিভাগ জুড়ে SPIBER MED-এর ডিজিটাল প্ল্যাটফর্ম, ই-কমার্স ও ডেটা সিস্টেমের নকশা ও নেতৃত্ব দেন।",
      ja: "テクノロジーの責任者——ヘルスケア各部門にわたり、SPIBER MEDのデジタルプラットフォーム、Eコマース、データシステムを設計します。",
    },
  },
  {
    key: "hafiz",
    name: "Md. Mahbub Hafiz",
    photo: "/hafiz-managing-body.jpeg",
    onHome: true,
    role: { en: "Director", bn: "পরিচালক", ja: "取締役" },
  },
  {
    key: "christina",
    name: "Christina Jayati Mendes",
    photo: "/toma-managing-body.jpeg",
    onHome: true,
    role: { en: "Director", bn: "পরিচালক", ja: "取締役" },
  },
  {
    key: "faria",
    name: "Faria Hossain Chowdhury",
    photo: "/faria-managing-body.jpeg",
    // A full-length photo: framed in on the face like the others.
    focus: { x: 54, y: 12, zoom: 1.6 },
    onHome: false,
    role: {
      en: "Associate Director · Digital Transformation",
      bn: "অ্যাসোসিয়েট ডিরেক্টর · ডিজিটাল ট্রান্সফরমেশন",
      ja: "アソシエイトディレクター · デジタルトランスフォーメーション",
    },
    bio: {
      en: "Digital transformation lead — drives SPIBER MED's technology adoption, process automation, and digital service delivery across its healthcare divisions.",
      bn: "ডিজিটাল ট্রান্সফরমেশন প্রধান — স্বাস্থ্যসেবা বিভাগ জুড়ে SPIBER MED-এর প্রযুক্তি গ্রহণ, প্রক্রিয়া অটোমেশন ও ডিজিটাল সেবা প্রদানের নেতৃত্ব দেন।",
      ja: "デジタルトランスフォーメーションの責任者——ヘルスケア各部門にわたり、SPIBER MEDの技術導入、業務自動化、デジタルサービス提供を推進します。",
    },
  },
];

/** One card, in the visitor's language. Plain data, so it crosses to clients. */
export type TeamMemberView = {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo: string;
  focus: TeamPhotoFocus;
  linkedinUrl: string;
  email: string;
  onHome: boolean;
};

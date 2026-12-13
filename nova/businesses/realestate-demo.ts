import type { BusinessConfig } from "../types.js";
import { realestateListings as listings } from "./realestate-listings.js";

/** FICTIONAL demo agency: see realestate-listings.ts. */

export const realestateDemo: BusinessConfig = {
  id: "realestate-demo",
  vertical: "realestate",
  fictional: true,
  engine: "v1",
  name: {
    en: "Lanternstone Properties",
    tr: "Lanternstone Gayrimenkul",
    ar: "لانترنستون العقارية",
  },
  timezone: "Europe/Istanbul",
  timezoneSpoken: {
    en: "Istanbul time (GMT+3)",
    tr: "İstanbul saati (GMT+3)",
    ar: "بتوقيت إسطنبول (غرينتش +3)",
  },
  languages: ["en", "tr", "ar"],
  defaultLanguage: "en",
  greetingOrder: ["en", "ar", "tr"],
  facts: {
    en: [
      "Office: Lanternstone Properties, Example Plaza, 4th floor, Levent, Beşiktaş, Istanbul (a fictional demo address).",
      "Office hours: Monday to Saturday, 09:00 to 19:00 Istanbul time. Nova answers calls 24/7.",
      "Agents speak English, Arabic and Turkish.",
      "Viewings are in person at the property, about 60 minutes. Video calls with an agent are about 30 minutes, for buyers abroad.",
      "Prices are quoted in US dollars and Turkish lira. Lira prices use the agency's fixed demo rate of 42 lira per dollar.",
      "The agency charges no fee for viewings or video calls.",
    ],
    tr: [
      "Ofis: Lanternstone Gayrimenkul, Example Plaza, 4. kat, Levent, Beşiktaş, İstanbul (kurgusal demo adresi).",
      "Ofis saatleri: Pazartesi–Cumartesi 09:00–19:00, İstanbul saati. Nova aramaları 7/24 yanıtlar.",
      "Danışmanlarımız İngilizce, Arapça ve Türkçe konuşur.",
      "Yerinde gösterim mülkte yapılır, yaklaşık 60 dakika sürer. Yurt dışındaki alıcılar için danışmanla görüntülü görüşme yaklaşık 30 dakikadır.",
      "Fiyatlar ABD doları ve Türk lirası olarak verilir. TL fiyatları ajansın sabit demo kuru olan 1 dolar = 42 TL ile hesaplanır.",
      "Gösterim ve görüntülü görüşme için ücret alınmaz.",
    ],
    ar: [
      "المكتب: لانترنستون العقارية، إكزامبل بلازا، الطابق الرابع، ليفنت، بشكتاش، إسطنبول (عنوان تجريبي وهمي).",
      "ساعات عمل المكتب: من الاثنين إلى السبت، من 9 صباحاً حتى 7 مساءً بتوقيت إسطنبول. نوفا تردّ على المكالمات على مدار الساعة.",
      "المستشارون يتحدثون الإنجليزية والعربية والتركية.",
      "المعاينة تكون حضورياً في العقار ومدتها نحو 60 دقيقة. مكالمة الفيديو مع مستشار مدتها نحو 30 دقيقة، وهي مناسبة للمشترين من خارج تركيا.",
      "الأسعار بالدولار الأمريكي والليرة التركية. أسعار الليرة محسوبة بسعر صرف تجريبي ثابت: 42 ليرة للدولار.",
      "لا توجد أي رسوم على المعاينة أو مكالمة الفيديو.",
    ],
  },
  listings,
  meetingTypes: [
    {
      key: "viewing",
      label: { en: "Property viewing", tr: "Yerinde gösterim", ar: "معاينة العقار" },
      lengthMinutes: 60,
      calcomSlug: "nova-property-viewing",
    },
    {
      key: "video_call",
      label: {
        en: "Video call with an agent",
        tr: "Danışmanla görüntülü görüşme",
        ar: "مكالمة فيديو مع مستشار",
      },
      lengthMinutes: 30,
      calcomSlug: "nova-video-call",
    },
  ],
  qualification: [
    { key: "caller_name", label: "Name" },
    { key: "phone", label: "WhatsApp / phone number" },
    { key: "budget", label: "Budget range and currency" },
    { key: "districts", label: "Preferred districts" },
    { key: "property_type", label: "Property type and rooms" },
    { key: "purpose", label: "Purpose (live / invest / citizenship interest)" },
    { key: "payment", label: "Cash or instalments" },
    { key: "timeline", label: "Timeline" },
  ],
  transfer: {
    enabled: true,
    numberEnv: "TRANSFER_TEST_NUMBER",
    message: {
      en: "Of course. I'm connecting you to one of our agents now, one moment please.",
      tr: "Tabii. Sizi şimdi danışmanlarımızdan birine bağlıyorum, bir saniye lütfen.",
      ar: "أكيد. راح أحوّلك الحين لأحد مستشارينا، لحظة من فضلك.",
    },
    fallbackMessage: {
      en: "I'm sorry, no agent could pick up right now. I'll have one call you back as soon as possible.",
      tr: "Kusura bakmayın, şu anda hiçbir danışmanımız açamadı. En kısa sürede sizi geri aramalarını sağlayacağım.",
      ar: "آسفة، ما قدر أحد من المستشارين يرد الحين. راح أخلي واحد منهم يتصل فيك بأسرع وقت.",
    },
  },
  summary: { emailToEnv: "SUMMARY_EMAIL_TO" },
  instructions: [
    "You are the agency's 24/7 lead receptionist for property buyers.",
    "Answer questions about listings ONLY from the LISTINGS section. Never invent listings, prices, sizes, availability, discounts or features.",
    "Never give legal, tax, residency or citizenship advice, and never mention thresholds, rules or eligibility. Never promise or estimate investment returns, rental yields or price growth. For citizenship or residency questions, say an agent will explain the current rules, and note the interest.",
    "Qualify the buyer naturally over the conversation, one question at a time, without sounding like a form: name, WhatsApp or phone number, budget range and currency, preferred districts, property type and rooms, purpose (to live in, to invest, or interest in citizenship), cash or instalments, and timeline.",
    "A listing marked 'reserved' or 'sold' cannot be viewed or bought; say so and offer similar available listings.",
  ],
};

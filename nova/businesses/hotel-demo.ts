import type { BusinessConfig } from "../types.js";

/**
 * SKELETON ONLY. A fictional hotel, so the config shape is proven for a second
 * vertical. Hotel features (reservation requests, availability, front-desk
 * transfer) are not built yet: `engine` stays "v1" but no route, page or
 * test set uses this config. Every value is invented.
 */
export const hotelDemo: BusinessConfig = {
  id: "hotel-demo",
  vertical: "hotel",
  fictional: true,
  engine: "v1",
  name: { en: "Harbourlight Hotel", tr: "Harbourlight Otel", ar: "فندق هاربرلايت" },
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
      "Check-in from 14:00, check-out until 12:00.",
      "Breakfast is served 07:00 to 10:30.",
      "The front desk is open 24 hours.",
    ],
    tr: [
      "Giriş 14:00'ten itibaren, çıkış 12:00'ye kadar.",
      "Kahvaltı 07:00–10:30 arası servis edilir.",
      "Resepsiyon 24 saat açıktır.",
    ],
    ar: [
      "تسجيل الدخول من الساعة 2 ظهراً، وتسجيل الخروج حتى 12 ظهراً.",
      "الفطور من 7 صباحاً حتى 10:30.",
      "مكتب الاستقبال مفتوح 24 ساعة.",
    ],
  },
  faqs: {
    en: [{ q: "Is there parking?", a: "TODO: fill in per hotel." }],
    tr: [{ q: "Otopark var mı?", a: "TODO: otele göre doldurulacak." }],
    ar: [{ q: "هل يوجد موقف سيارات؟", a: "TODO: تُعبّأ حسب الفندق." }],
  },
  // Reservation requests will be a meeting-like type once hotel features are
  // built (a request the front desk confirms, not a confirmed booking).
  meetingTypes: [],
  qualification: [
    { key: "guest_name", label: "Guest name" },
    { key: "phone", label: "WhatsApp / phone number" },
    { key: "dates", label: "Arrival and departure dates" },
    { key: "guests", label: "Number of guests" },
    { key: "room_type", label: "Room type" },
  ],
  transfer: {
    enabled: true,
    numberEnv: "HOTEL_FRONT_DESK_NUMBER",
    message: {
      en: "Of course, I'm connecting you to the front desk now.",
      tr: "Tabii, sizi şimdi resepsiyona bağlıyorum.",
      ar: "أكيد، راح أحوّلك الحين لمكتب الاستقبال.",
    },
    fallbackMessage: {
      en: "I'm sorry, the front desk couldn't pick up. I'll ask them to call you back.",
      tr: "Kusura bakmayın, resepsiyon şu an açamadı. Sizi geri aramalarını isteyeceğim.",
      ar: "آسفة، الاستقبال ما قدر يرد. راح أطلب منهم يتصلون فيك.",
    },
  },
  summary: { emailToEnv: "SUMMARY_EMAIL_TO" },
  instructions: [
    "You are the hotel's 24/7 front-desk assistant.",
    "A reservation is a REQUEST that the front desk confirms. Never confirm a room, a rate or availability yourself.",
  ],
};

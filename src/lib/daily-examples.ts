// Daily song examples — 14-day no-repeat rotation for TikTok / Reels / WhatsApp.
// One example per day: occasion, language, style, ready prompt, hook, caption.
// After day 14 the cycle repeats with a new cycle number — log each post in
// docs/daily-song-examples-tracking.md (format below) so nothing repeats early.

export interface DailyExample {
  day: number; // 1..14
  occasion: string;
  recipient: string;
  language: "Arabic (Khaleeji)" | "Malayalam" | "Hindi" | "English";
  style: string;
  mood: string;
  prompt: string;
  hook: string;
  captionEn: string;
  captionAr?: string;
}

const cap = (hook: string, occasion: string) =>
  `🎵 ${hook}\nToday's gift-song idea: ${occasion}. Turn your memory into a song — free 45s previews, 3/day.\n#MemoryToMelody #GiftSong #AISong #Dubai #UAE`;

export const DAILY_EXAMPLES: DailyExample[] = [
  {
    day: 1,
    occasion: "For Mother",
    recipient: "Ummi / Amma",
    language: "Arabic (Khaleeji)",
    style: "Khaleeji",
    mood: "Nostalgic",
    prompt: "أغنية خليجية لأمي في دبي، شكراً على دعائها وحبها الذي لا ينتهي",
    hook: "يا أمي دعاكِ نور دربي — a Khaleeji song for mother",
    captionEn: cap("يا أمي دعاكِ نور دربي", "a Khaleeji song for your mother"),
    captionAr:
      "🎵 يا أمي دعاكِ نور دربي\nحوّل ذكرياتك إلى أغنية هدية لأمك. معاينة مجانية ٤٥ ثانية.\n#MemoryToMelody #أغنية_هدية #دبي",
  },
  {
    day: 2,
    occasion: "Birthday",
    recipient: "Best friend",
    language: "English",
    style: "Pop",
    mood: "Celebration",
    prompt: "Birthday song for my best friend in Dubai, ten years of laughter and late-night karak",
    hook: "Ten years of karak and laughter — happy birthday",
    captionEn: cap("Ten years of karak and laughter", "a birthday song for your best friend"),
  },
  {
    day: 3,
    occasion: "Wedding",
    recipient: "Bride & groom",
    language: "Malayalam",
    style: "Acoustic",
    mood: "Romantic",
    prompt:
      "Malayalam wedding song for a Kerala couple starting life together in Dubai, monsoon memories and new beginnings",
    hook: "Mazha pole nee vannu — a Malayalam wedding song",
    captionEn: cap("Mazha pole nee vannu", "a Malayalam wedding gift song"),
  },
  {
    day: 4,
    occasion: "Ramadan / Eid",
    recipient: "Family",
    language: "Arabic (Khaleeji)",
    style: "Arabic Oud Fusion",
    mood: "Calm",
    prompt: "أغنية رمضانية هادئة بالعود عن لمّة العائلة في الإمارات وروح الشهر الفضيل",
    hook: "لمّة رمضان تجمعنا — an oud Ramadan family song",
    captionEn: cap("لمّة رمضان تجمعنا", "a Ramadan / Eid family song"),
    captionAr:
      "🎵 لمّة رمضان تجمعنا\nأغنية هدية لعائلتك في رمضان. معاينة مجانية ٤٥ ثانية.\n#MemoryToMelody #رمضان #أغنية_هدية",
  },
  {
    day: 5,
    occasion: "Anniversary",
    recipient: "Wife",
    language: "Hindi",
    style: "Bollywood",
    mood: "Romantic",
    prompt:
      "Hindi anniversary song for my wife, from Mumbai trains to Dubai skyline, five years together",
    hook: "Mumbai se Dubai tak, tu hi mera safar",
    captionEn: cap("Mumbai se Dubai tak", "a Hindi anniversary song for your wife"),
  },
  {
    day: 6,
    occasion: "Baby / Newborn",
    recipient: "Newborn baby",
    language: "English",
    style: "Piano Ballad",
    mood: "Joyful",
    prompt: "Welcome song for our newborn daughter, first morning light in our Dubai home",
    hook: "First light, little star — welcome home",
    captionEn: cap("First light, little star", "a newborn welcome song"),
  },
  {
    day: 7,
    occasion: "For Father",
    recipient: "Baba / Acha",
    language: "Malayalam",
    style: "Piano Ballad",
    mood: "Nostalgic",
    prompt:
      "Malayalam song for my father who worked 30 years in the Gulf so we could study, thank you Acha",
    hook: "Acha, ninte swapnam aanu njangal — thank you father",
    captionEn: cap("Acha, ninte swapnam aanu njangal", "a Malayalam song for father"),
  },
  {
    day: 8,
    occasion: "Love / Valentine",
    recipient: "Partner",
    language: "Arabic (Khaleeji)",
    style: "Arabic Pop",
    mood: "Romantic",
    prompt: "أغنية حب عربية لشريكة حياتي، لقاؤنا الأول على كورنيش أبوظبي",
    hook: "على الكورنيش بدأت حكايتنا — an Arabic love song",
    captionEn: cap("على الكورنيش بدأت حكايتنا", "an Arabic love song"),
    captionAr:
      "🎵 على الكورنيش بدأت حكايتنا\nأغنية حب هدية من ذكرياتك. معاينة مجانية ٤٥ ثانية.\n#MemoryToMelody #أغنية_حب #دبي",
  },
  {
    day: 9,
    occasion: "Thank You",
    recipient: "Teacher / mentor",
    language: "Hindi",
    style: "Acoustic",
    mood: "Hopeful",
    prompt: "Hindi thank-you song for my teacher who believed in me when nobody else did",
    hook: "Aapne diya hausla — a thank-you song",
    captionEn: cap("Aapne diya hausla", "a Hindi thank-you song"),
  },
  {
    day: 10,
    occasion: "Birthday",
    recipient: "Daughter",
    language: "English",
    style: "Pop",
    mood: "Joyful",
    prompt:
      "Birthday song for my daughter turning seven, dancing in the living room in her favourite yellow dress",
    hook: "Seven candles, yellow dress, dancing queen",
    captionEn: cap("Seven candles, yellow dress", "a daughter's birthday song"),
  },
  {
    day: 11,
    occasion: "Wedding",
    recipient: "Sister",
    language: "Arabic (Khaleeji)",
    style: "Khaleeji",
    mood: "Celebration",
    prompt: "أغنية زفاف خليجية لأختي، فرحة العائلة كلها في الشارقة",
    hook: "زفّوا العروس بالفرح — a Khaleeji wedding song for sister",
    captionEn: cap("زفّوا العروس بالفرح", "a Khaleeji wedding song for your sister"),
    captionAr:
      "🎵 زفّوا العروس بالفرح\nأغنية زفاف هدية لأختك. معاينة مجانية ٤٥ ثانية.\n#MemoryToMelody #أغنية_زفاف #الشارقة",
  },
  {
    day: 12,
    occasion: "For Mother",
    recipient: "Amma",
    language: "Malayalam",
    style: "Acoustic",
    mood: "Nostalgic",
    prompt:
      "Malayalam song for Amma back home in Wayanad, her cooking, her prayers, missing home from Dubai",
    hook: "Amma, ninte kai pakam — missing home",
    captionEn: cap("Amma, ninte kai pakam", "a Malayalam song for Amma back home"),
  },
  {
    day: 13,
    occasion: "Anniversary",
    recipient: "Husband",
    language: "English",
    style: "R&B Soul",
    mood: "Romantic",
    prompt:
      "Anniversary song for my husband, fifteen years, two kids, one small apartment that became a home",
    hook: "Fifteen years, one home, still my favourite song",
    captionEn: cap("Fifteen years, one home", "an anniversary song for your husband"),
  },
  {
    day: 14,
    occasion: "Just Because",
    recipient: "Expat friend abroad",
    language: "Hindi",
    style: "Bollywood",
    mood: "Hopeful",
    prompt: "Hindi song for my friend who left Dubai for Canada, distance cannot break our dosti",
    hook: "Dooriyan hain, dosti nahi tooti",
    captionEn: cap("Dooriyan hain, dosti nahi tooti", "a Hindi friendship song across distance"),
  },
];

/** Epoch day number (UTC) — stable across timezones for the rotation. */
export const epochDay = (d: Date) =>
  Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86_400_000);

export interface TodaysExample {
  example: DailyExample;
  cycle: number; // 1-based, increments every 14 days
  dateISO: string;
}

export function exampleForDate(d = new Date()): TodaysExample {
  const e = epochDay(d);
  const idx = ((e % 14) + 14) % 14;
  return {
    example: DAILY_EXAMPLES[idx]!,
    cycle: Math.floor(e / 14) + 1,
    dateISO: d.toISOString().slice(0, 10),
  };
}

/** One tracking-log row (markdown table) — paste into the tracking file after posting. */
export function trackingRow(t: TodaysExample, channels: string, link = ""): string {
  const ex = t.example;
  return `| ${t.dateISO} | ${t.cycle} | ${ex.day} | ${ex.occasion} | ${ex.language} | ${ex.style} | ${ex.hook} | ${channels} | ${link} |`;
}

export const TRACKING_HEADER =
  "| Date | Cycle | Day | Occasion | Language | Style | Hook | Channels | Link |\n|---|---|---|---|---|---|---|---|---|";

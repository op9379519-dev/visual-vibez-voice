/**
 * Official verified prebuilt voices for gemini-3.8-flash-tts
 * Source: Google AI Studio / Gemini TTS documentation (30 curated studio voices)
 * Plus style presets mapped to speech_metadata.style (kept OUT of verbatim transcript text).
 */

window.VVV_MODEL = 'gemini-3.8-flash-tts';

window.VVV_PREBUILT_VOICES = [
  // Featured Indian creator favorites first
  { id: 'Puck', name: 'Puck', trait: 'Upbeat', group: 'Featured', note: 'Energetic • Reels & Funny' },
  { id: 'Sulafat', name: 'Sulafat', trait: 'Warm', group: 'Featured', note: 'Warm • Story & Friendly' },
  { id: 'Kore', name: 'Kore', trait: 'Firm', group: 'Featured', note: 'Crisp • Clear & Bold' },
  { id: 'Charon', name: 'Charon', trait: 'Informative', group: 'Featured', note: 'Steady • News & Explainer' },
  { id: 'Aoede', name: 'Aoede', trait: 'Breezy', group: 'Featured', note: 'Natural • Lifestyle & Casual' },
  { id: 'Fenrir', name: 'Fenrir', trait: 'Excitable', group: 'Featured', note: 'High energy • Punchy hooks' },

  // All remaining official prebuilt catalog voices
  { id: 'Achernar', name: 'Achernar', trait: 'Soft', group: 'All 30 Studio Voices', note: 'Soft & calm' },
  { id: 'Achird', name: 'Achird', trait: 'Friendly', group: 'All 30 Studio Voices', note: 'Warm friend vibe' },
  { id: 'Algenib', name: 'Algenib', trait: 'Gravelly', group: 'All 30 Studio Voices', note: 'Deep textured voice' },
  { id: 'Algieba', name: 'Algieba', trait: 'Smooth', group: 'All 30 Studio Voices', note: 'Silky narration' },
  { id: 'Alnilam', name: 'Alnilam', trait: 'Firm', group: 'All 30 Studio Voices', note: 'Confident & grounded' },
  { id: 'Autonoe', name: 'Autonoe', trait: 'Bright', group: 'All 30 Studio Voices', note: 'Clear & lively' },
  { id: 'Callirrhoe', name: 'Callirrhoe', trait: 'Easy-going', group: 'All 30 Studio Voices', note: 'Relaxed everyday chat' },
  { id: 'Despina', name: 'Despina', trait: 'Smooth', group: 'All 30 Studio Voices', note: 'Polished studio tone' },
  { id: 'Enceladus', name: 'Enceladus', trait: 'Breathy', group: 'All 30 Studio Voices', note: 'Intimate whispery vibe' },
  { id: 'Erinome', name: 'Erinome', trait: 'Clear', group: 'All 30 Studio Voices', note: 'Sharp clarity' },
  { id: 'Gacrux', name: 'Gacrux', trait: 'Mature', group: 'All 30 Studio Voices', note: 'Experienced narrator' },
  { id: 'Iapetus', name: 'Iapetus', trait: 'Clear', group: 'All 30 Studio Voices', note: 'Articulate presenter' },
  { id: 'Laomedeia', name: 'Laomedeia', trait: 'Upbeat', group: 'All 30 Studio Voices', note: 'Bright & bubbly' },
  { id: 'Leda', name: 'Leda', trait: 'Youthful', group: 'All 30 Studio Voices', note: 'Fresh & young' },
  { id: 'Orus', name: 'Orus', trait: 'Firm', group: 'All 30 Studio Voices', note: 'Strong broadcast tone' },
  { id: 'Pulcherrima', name: 'Pulcherrima', trait: 'Forward', group: 'All 30 Studio Voices', note: 'Direct & dynamic' },
  { id: 'Rasalgethi', name: 'Rasalgethi', trait: 'Informative', group: 'All 30 Studio Voices', note: 'Educational & calm' },
  { id: 'Sadachbia', name: 'Sadachbia', trait: 'Lively', group: 'All 30 Studio Voices', note: 'Expressive & animated' },
  { id: 'Sadaltager', name: 'Sadaltager', trait: 'Knowledgeable', group: 'All 30 Studio Voices', note: 'Documentary feel' },
  { id: 'Schedar', name: 'Schedar', trait: 'Even', group: 'All 30 Studio Voices', note: 'Balanced pacing' },
  { id: 'Umbriel', name: 'Umbriel', trait: 'Easy-going', group: 'All 30 Studio Voices', note: 'Chill & approachable' },
  { id: 'Vindemiatrix', name: 'Vindemiatrix', trait: 'Gentle', group: 'All 30 Studio Voices', note: 'Kind & soothing' },
  { id: 'Zephyr', name: 'Zephyr', trait: 'Bright', group: 'All 30 Studio Voices', note: 'Crisp & optimistic' },
  { id: 'Zubenelgenubi', name: 'Zubenelgenubi', trait: 'Casual', group: 'All 30 Studio Voices', note: 'Natural hangout vibe' }
];

window.VVV_STYLES = [
  {
    id: 'funny',
    label: 'Funny Friend',
    sub: 'मज़ेदार दोस्त',
    icon: 'smile',
    prompt: 'warm, witty, laughing best friend telling a funny story with playful energy, expressive comic timing, bright smiling voice, and natural conversational flow'
  },
  {
    id: 'reel',
    label: 'Punchy Reel',
    sub: 'पंचदार रील',
    icon: 'zap',
    prompt: 'high-energy, bold, crisp social media reel voiceover with punchy hook emphasis, confident youthful excitement, tight energetic cadence, and captivating presence'
  },
  {
    id: 'calm',
    label: 'Calm Story',
    sub: 'शांत कहानी',
    icon: 'moon',
    prompt: 'calm, warm, soothing master storyteller narration with gentle emotional richness, smooth unhurried cadence, soft studio intimacy, and natural thoughtful pauses'
  },
  {
    id: 'news',
    label: 'News',
    sub: 'समाचार',
    icon: 'mic',
    prompt: 'authoritative, crisp, trustworthy broadcast news anchor delivery with clear neutral diction, steady professional rhythm, measured pauses, and objective confidence'
  }
];

window.VVV_SAMPLE_SCRIPTS = {
  hi: 'अरे यार, सुनो! <short pause> आज एक ऐसी कमाल की बात बताता हूँ जिसे सुनकर तुम बोलोगे — भाई पहले क्यों नहीं बताया? <laugh> विज़ुअल वाइब्ज़ वॉइस के साथ अब हिंदी और गुजराती वॉइसओवर बनाना हो गया है बिल्कुल आसान। बस स्क्रिप्ट पेस्ट करो, आवाज़ चुनो, स्टाइल दबाओ और तैयार!',
  gu: 'અરે દોસ્ત, સાંભળ! <short pause> આજે હું તમને એક એવી મજેદાર વાત કહેવાનો છું જે સાંભળીને તમે પણ હસી પડશો. <laugh> વિઝ્યુઅલ વાઇબ્ઝ વોઇસ સાથે હવે ગુજરાતી અને હિન્દી વોઇસઓવર બનાવવું એકદમ સરળ થઈ ગયું છે. બસ સ્ક્રિપ્ટ લખો, અવાજ પસંદ કરો અને સીધો ડાઉનલોડ કરો!'
};

window.VVV_PREVIEW_LINES = {
  hi: 'नमस्ते! मैं विज़ुअल वाइब्ज़ वॉइस के लिए तैयार हूँ।',
  gu: 'નમસ્તે! હું વિઝ્યુઅલ વાઇબ્ઝ વોઇસ માટે તૈયાર છું.',
  en: 'Hi there! Ready to record with Visual Vibez Voice.'
};

window.VVV_VOCAL_TAGS = [
  { tag: '<short pause>', label: 'Pause' },
  { tag: '<laugh>', label: 'Laugh' },
  { tag: '<sigh>', label: 'Sigh' },
  { tag: '<breath>', label: 'Breath' }
];

/* ======================================================================
   IBRAHIM TRADERS: website settings and products.
   Edit the values below (phone, WhatsApp, address, UPI, timings, products, rates).
   Text can be one string, or { en:'…', hi:'…', ur:'…' } for each language.
   ====================================================================== */
const N = (en, hi, ur, hl) => ({ en, hi, ur, hl });
window.STORE = {
  id: 'ibrahim',
  type: 'wholesale',
  name: 'Ibrahim Traders',
  mark: 'IT',
  tagline: N('Wholesale grains, pulses & daily essentials', 'अनाज, दाल और रोज़ की ज़रूरत का होलसेल', 'اناج، دال اور روزمرہ ضروریات کا ہول سیل', 'Anaaj, dal aur roz ki zaroorat ka wholesale'),
  // ---- CONTACT (fill these in) ----
  phone: '',
  whatsapp: '',         // e.g. '919876543210'
  upi: '',              // e.g. 'ibrahimtraders@okaxis'
  email: '',
  address: '',
  mapQuery: '',
  gstin: '',
  orderPrefix: 'IT',
  hours: [
    { label:N('Mon – Sat','सोम – शनि','پیر – ہفتہ','Som – Shani'), days:[1,2,3,4,5,6], open:'08:00', close:'21:00' },
    { label:N('Sunday','रविवार','اتوار','Ravivaar'), days:[0], open:'09:00', close:'14:00' }
  ],
  delivery: { fee: 50, freeAbove: 2000, note:N('Free above ₹2,000 · same-day in city', '₹2,000 से ऊपर मुफ़्त · शहर में उसी दिन', '₹2,000 سے اوپر مفت · شہر میں اسی دن', '₹2,000 se upar free · city mein same day') },
  waGreeting: 'Hi Ibrahim Traders, please share today’s rate list.',
  theme: {
    bg:'#fbf8f1', surface:'#ffffff', surface2:'#f4efe3', ink:'#16251b', ink2:'#3d4a40', muted:'#7c857d', line:'#e6e0d1',
    accent:'#1f6b3a', 'accent-ink':'#ffffff', accent2:'#f2b632', dark:'#123520', soft:'#e5f0e3',
    head:'"Plus Jakarta Sans","Inter",system-ui,sans-serif', body:'"Plus Jakarta Sans","Inter",system-ui,sans-serif',
    hero:'radial-gradient(60% 80% at 90% 10%,rgba(242,182,50,.35),transparent 60%),radial-gradient(50% 70% at 0% 100%,rgba(120,190,100,.25),transparent 60%),linear-gradient(150deg,#1f6b3a,#0d331c 80%)',
    'hero-pattern':'radial-gradient(rgba(255,255,255,.08) 1.2px,transparent 1.2px) 0 0/18px 18px',
    offer:'radial-gradient(60% 120% at 100% 0%,rgba(242,182,50,.45),transparent 60%),linear-gradient(135deg,#1f6b3a,#0d331c)'
  },
  hero: {
    eyebrow:N('Wholesale · Retail · Home delivery','होलसेल · रिटेल · होम डिलीवरी','ہول سیل · ریٹیل · ہوم ڈیلیوری','Wholesale · Retail · Home delivery'),
    title:N('Your kitchen’s <em>trusted</em> wholesaler.','आपकी रसोई का <em>भरोसेमंद</em> होलसेलर।','آپ کے کچن کا <em>بھروسہ مند</em> ہول سیلر۔','Aapki rasoi ka <em>bharosemand</em> wholesaler.'),
    lead:N('Rice, dal, atta, sugar, edible oil, soaps, detergents and more, at honest wholesale rates for homes, kirana stores and hotels.',
           'चावल, दाल, आटा, चीनी, तेल, साबुन, सर्फ़ और बहुत कुछ: घर, किराना दुकान और होटल के लिए सही होलसेल रेट पर।',
           'چاول، دال، آٹا، چینی، تیل، صابن، سرف اور بہت کچھ: گھر، کریانہ دکان اور ہوٹل کے لیے صحیح ہول سیل ریٹ پر۔',
           'Chawal, dal, atta, cheeni, tel, sabun, surf aur bahut kuch: ghar, kirana dukaan aur hotel ke liye sahi wholesale rate pe.'),
    art:'sack',
    stats:[ { v:'8', l:N('Categories','कैटेगरी','کیٹیگری','Category') }, { v:'1 kg – 50 kg', l:N('Pack sizes','पैक साइज़','پیک سائز','Pack size') }, { v:'Same day', l:N('City delivery','शहर में डिलीवरी','شہر میں ڈیلیوری','City delivery') } ],
    floats:[ { ic:'leaf', t:N('Fresh stock daily','रोज़ ताज़ा स्टॉक','روز تازہ اسٹاک','Roz fresh stock') }, { ic:'truck', t:N('Bulk delivery','थोक डिलीवरी','تھوک ڈیلیوری','Bulk delivery') } ]
  },
  trust: [
    { ic:'tag', title:N('Wholesale rates','होलसेल रेट','ہول سیل ریٹ','Wholesale rate'), sub:N('For homes & shops','घर और दुकान दोनों के लिए','گھر اور دکان دونوں کے لیے','Ghar aur dukaan dono ke liye') },
    { ic:'leaf', title:N('Fresh stock','ताज़ा माल','تازہ مال','Fresh maal'), sub:N('New stock every week','हर हफ़्ते नया माल','ہر ہفتے نیا مال','Har hafte naya maal') },
    { ic:'truck', title:N('Same-day delivery','उसी दिन डिलीवरी','اسی دن ڈیلیوری','Same-day delivery'), sub:N('Within the city','शहर के अंदर','شہر کے اندر','City ke andar') },
    { ic:'receipt', title:N('Proper bill','पक्का बिल','پکا بل','Pakka bill'), sub:N('GST invoice available','GST बिल मिलेगा','GST بل ملے گا','GST bill milega') }
  ],
  newTitle:N('Daily essentials','रोज़ की ज़रूरत','روزمرہ ضروریات','Roz ki zaroorat'),
  featuredTitle:N('Most ordered','सबसे ज़्यादा मँगाया गया','سب سے زیادہ منگوایا گیا','Sabse zyada mangaya gaya'),
  offer: { title:N('Shop owner? Get today’s rate list','दुकानदार हैं? आज की रेट लिस्ट पाएँ','دکاندار ہیں؟ آج کی ریٹ لسٹ لیں','Dukaandaar ho? Aaj ki rate list lo'),
           text:N('Kirana stores, hotels and caterers get our daily wholesale rate list on WhatsApp, with special prices on bulk orders.','किराना दुकान, होटल और कैटरर्स को रोज़ की होलसेल रेट लिस्ट WhatsApp पर मिलती है: थोक ऑर्डर पर खास रेट।','کریانہ دکان، ہوٹل اور کیٹررز کو روز کی ہول سیل ریٹ لسٹ WhatsApp پر ملتی ہے: تھوک آرڈر پر خاص ریٹ۔','Kirana dukaan, hotel aur caterers ko roz ki wholesale rate list WhatsApp pe milti hai: bulk order pe khaas rate.'),
           wa:'Hi Ibrahim Traders, please add me to your daily rate list.' },
  about: {
    title:N('Wholesale you can trust','भरोसे का होलसेल','بھروسے کا ہول سیل','Bharose ka wholesale'),
    text:N('Ibrahim Traders supplies grains, pulses, flour, sugar, edible oil and household essentials to families, kirana stores and hotels. Honest weight, fair rates and quick delivery: order on WhatsApp or visit the shop.',
           'इब्राहिम ट्रेडर्स परिवारों, किराना दुकानों और होटलों को अनाज, दाल, आटा, चीनी, तेल और घर का ज़रूरी सामान देते हैं। सही तौल, सही रेट और जल्दी डिलीवरी: WhatsApp पर ऑर्डर करें या दुकान पर आएँ।',
           'ابراہیم ٹریڈرز خاندانوں، کریانہ دکانوں اور ہوٹلوں کو اناج، دال، آٹا، چینی، تیل اور گھر کا ضروری سامان دیتے ہیں۔ صحیح تول، صحیح ریٹ اور جلد ڈیلیوری: WhatsApp پر آرڈر کریں یا دکان پر آئیں۔',
           'Ibrahim Traders parivaron, kirana dukaanon aur hotelon ko anaaj, dal, atta, cheeni, tel aur ghar ka zaroori saaman dete hain. Sahi taul, sahi rate aur jaldi delivery: WhatsApp pe order karo ya dukaan pe aao.'),
    points:[ { v:'1–50 kg', l:N('Any quantity','कोई भी मात्रा','کوئی بھی مقدار','Koi bhi maatra') }, { v:'Same day', l:N('City delivery','शहर में डिलीवरी','شہر میں ڈیلیوری','City delivery') } ],
    art:'bowl'
  },
  categories: [
    { id:'rice',  name:N('Rice & grains','चावल और अनाज','چاول اور اناج','Chawal & anaaj'), art:'sack',   bg:'#c8963a', fg:'#fff7e6' },
    { id:'dal',   name:N('Dal & pulses','दाल','دال','Dal'),                                    art:'bowl',   bg:'#b5622a', fg:'#ffeedd' },
    { id:'atta',  name:N('Atta & flour','आटा','آٹا','Atta'),                                    art:'sack',   bg:'#9a7a4c', fg:'#fbf1df' },
    { id:'sugar', name:N('Sugar & salt','चीनी और नमक','چینی اور نمک','Cheeni & namak'),        art:'jar',    bg:'#4f7f95', fg:'#eaf6fb' },
    { id:'oil',   name:N('Edible oil','खाने का तेल','کھانے کا تیل','Khaane ka tel'),             art:'bottle', bg:'#c79a12', fg:'#fffbe8' },
    { id:'soap',  name:N('Soaps','साबुन','صابن','Sabun'),                                       art:'soap',   bg:'#3f86a8', fg:'#ebf7fd' },
    { id:'deter', name:N('Detergents','सर्फ़ / डिटर्जेंट','سرف / ڈٹرجنٹ','Surf / detergent'),    art:'box',    bg:'#4361b8', fg:'#eef2ff' },
    { id:'tea',   name:N('Tea & spices','चाय और मसाले','چائے اور مسالے','Chai & masale'),        art:'packet', bg:'#a2452a', fg:'#ffece5' }
  ],
  /* Products. packs: each pack size with its price. Mark a pack out:true when out of stock.
     Rates are sample values: update them to your current wholesale rates. */
  products: [
    { id:'basmati', cat:'rice', name:N('Basmati rice','बासमती चावल','باسمتی چاول','Basmati chawal'), sub:N('Long grain, aged','लंबा दाना, पुराना','لمبا دانہ، پرانا','Lamba daana, purana'), packs:[{label:'1 kg',price:110},{label:'5 kg',price:530},{label:'25 kg bag',price:2550}], featured:true, isNew:true, moq:'1 kg' },
    { id:'sona', cat:'rice', name:N('Sona Masoori rice','सोना मसूरी चावल','سونا مسوری چاول','Sona Masoori chawal'), packs:[{label:'1 kg',price:56},{label:'10 kg',price:540},{label:'25 kg bag',price:1325}], isNew:true },
    { id:'toor', cat:'dal', name:N('Toor dal','तूर दाल','تور دال','Toor dal'), packs:[{label:'1 kg',price:142},{label:'5 kg',price:695},{label:'30 kg bag',price:4080}], featured:true, isNew:true },
    { id:'moong', cat:'dal', name:N('Moong dal','मूंग दाल','مونگ دال','Moong dal'), packs:[{label:'1 kg',price:118},{label:'5 kg',price:580},{label:'30 kg bag',price:3420}] },
    { id:'chana', cat:'dal', name:N('Chana dal','चना दाल','چنا دال','Chana dal'), packs:[{label:'1 kg',price:88},{label:'5 kg',price:430},{label:'30 kg bag',price:2520, out:true}], featured:true },
    { id:'masoor', cat:'dal', name:N('Masoor dal','मसूर दाल','مسور دال','Masoor dal'), packs:[{label:'1 kg',price:96},{label:'5 kg',price:470},{label:'30 kg bag',price:2760}] },
    { id:'atta', cat:'atta', name:N('Wheat atta','गेहूँ का आटा','گندم کا آٹا','Gehun ka atta'), sub:N('Chakki fresh','चक्की ताज़ा','چکی تازہ','Chakki fresh'), packs:[{label:'5 kg',price:210},{label:'10 kg',price:400},{label:'50 kg bag',price:1950}], featured:true, isNew:true },
    { id:'besan', cat:'atta', name:N('Besan','बेसन','بیسن','Besan'), packs:[{label:'1 kg',price:92},{label:'5 kg',price:450}] },
    { id:'sugar', cat:'sugar', name:N('Sugar','चीनी','چینی','Cheeni'), packs:[{label:'1 kg',price:45},{label:'5 kg',price:220},{label:'50 kg bag',price:2180}], featured:true, isNew:true },
    { id:'salt', cat:'sugar', name:N('Iodised salt','आयोडीन नमक','آیوڈین نمک','Iodine namak'), packs:[{label:'1 kg',price:22},{label:'25 × 1 kg',price:500}] },
    { id:'sunoil', cat:'oil', name:N('Sunflower oil','सूरजमुखी तेल','سورج مکھی تیل','Sunflower tel'), packs:[{label:'1 L pouch',price:135},{label:'5 L can',price:650},{label:'15 L tin',price:1890}], featured:true, isNew:true },
    { id:'mustard', cat:'oil', name:N('Mustard oil','सरसों का तेल','سرسوں کا تیل','Sarson ka tel'), packs:[{label:'1 L',price:165},{label:'5 L can',price:800},{label:'15 L tin',price:2350}] },
    { id:'soap4', cat:'soap', name:N('Bath soap (pack of 4)','नहाने का साबुन (4 का पैक)','نہانے کا صابن (4 کا پیک)','Nahaane ka sabun (4 pack)'), packs:[{label:'1 pack',price:150},{label:'12 packs',price:1700}] },
    { id:'washbar', cat:'soap', name:N('Detergent bar','कपड़े धोने का साबुन','کپڑے دھونے کا صابن','Kapde dhone ka sabun'), packs:[{label:'1 kg (4 bars)',price:95},{label:'10 kg',price:900}] },
    { id:'powder', cat:'deter', name:N('Detergent powder','डिटर्जेंट पाउडर','ڈٹرجنٹ پاؤڈر','Detergent powder'), packs:[{label:'1 kg',price:120},{label:'5 kg',price:570},{label:'Carton (10 kg)',price:1100}], featured:true },
    { id:'tea', cat:'tea', name:N('Tea (CTC)','चाय पत्ती','چائے پتی','Chai patti'), packs:[{label:'250 g',price:135},{label:'1 kg',price:520}], isNew:true },
    { id:'haldi', cat:'tea', name:N('Turmeric powder','हल्दी पाउडर','ہلدی پاؤڈر','Haldi powder'), packs:[{label:'200 g',price:60},{label:'1 kg',price:280}] },
    { id:'mirchi', cat:'tea', name:N('Red chilli powder','लाल मिर्च पाउडर','لال مرچ پاؤڈر','Laal mirch powder'), packs:[{label:'200 g',price:70},{label:'1 kg',price:330}] }
  ]
};

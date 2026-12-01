/* ======================================================================
   ZEESHAN FOOTWEAR: website settings and products.
   Edit the values below (phone, WhatsApp, address, UPI, timings, products).
   Text can be one string, or { en:'…', hi:'…', ur:'…' } for each language.
   ====================================================================== */
window.STORE = {
  id: 'zeeshan',
  type: 'footwear',
  name: 'Zeeshan Footwear',
  mark: 'Z',
  tagline: { en:'Premium footwear & leather for men', hi:'पुरुषों के लिए प्रीमियम जूते और लेदर', ur:'مردوں کے لیے پریمیم جوتے اور لیدر', hl:'Mardon ke liye premium joote aur leather' },
  // ---- CONTACT (fill these in) ----
  phone: '',            // e.g. '+91 98765 43210'
  whatsapp: '',         // e.g. '919876543210' (country code + number, digits only)
  upi: '',              // e.g. 'zeeshanfootwear@okhdfc'. Leave empty to hide UPI payment
  email: '',
  address: '',          // e.g. 'Shop 12, Main Bazaar, Your City'
  mapQuery: '',         // optional: exact Google Maps search text for the shop
  gstin: '',
  orderPrefix: 'ZF',
  hours: [
    { label:{ en:'Mon – Sat', hi:'सोम – शनि', ur:'پیر – ہفتہ', hl:'Som – Shani' }, days:[1,2,3,4,5,6], open:'10:30', close:'21:30' },
    { label:{ en:'Sunday', hi:'रविवार', ur:'اتوار', hl:'Ravivaar' }, days:[0], open:'11:00', close:'20:00' }
  ],
  delivery: { fee: 0, freeAbove: 0, note:{ en:'Free delivery within the city', hi:'शहर में मुफ़्त डिलीवरी', ur:'شہر میں مفت ڈیلیوری', hl:'City mein free delivery' } },
  waGreeting: 'Hi Zeeshan Footwear, I would like to know more about your collection.',
  theme: {
    bg:'#f6f2eb', surface:'#fffdf9', surface2:'#f2ebe1', ink:'#1b1714', ink2:'#4a423b', muted:'#8c8279', line:'#e7ddd0',
    accent:'#8b4a22', 'accent-ink':'#ffffff', accent2:'#d9b36d', dark:'#1d1814', soft:'#f1e4d6',
    head:'"Fraunces",Georgia,serif',
    hero:'radial-gradient(70% 90% at 85% 20%,rgba(176,106,55,.55),transparent 60%),radial-gradient(50% 60% at 0% 100%,rgba(217,179,109,.18),transparent 60%),linear-gradient(160deg,#2e261f,#120f0c 80%)',
    'hero-pattern':'repeating-linear-gradient(45deg,rgba(255,255,255,.025) 0 2px,transparent 2px 7px)',
    offer:'radial-gradient(60% 120% at 100% 0%,rgba(217,179,109,.35),transparent 60%),linear-gradient(135deg,#6b3518,#2a1a10)'
  },
  hero: {
    eyebrow:{ en:'New season collection', hi:'नए सीज़न का कलेक्शन', ur:'نئے سیزن کا کلیکشن', hl:'Naye season ka collection' },
    title:{ en:'Step out in <em>timeless</em> leather.', hi:'हर कदम पर <em>शान</em>।', ur:'ہر قدم پر <em>شان</em>۔', hl:'Har kadam pe <em>shaan</em>.' },
    lead:{ en:'Formal shoes, Chelsea boots, hand-crafted Peshawari chappals, leather jackets, belts, wallets and bags, from the brands you trust.',
           hi:'फ़ॉर्मल जूते, चेल्सी बूट, हाथ से बनी पेशावरी चप्पल, लेदर जैकेट, बेल्ट, वॉलेट और बैग: भरोसेमंद ब्रांड्स के साथ।',
           ur:'فارمل جوتے، چیلسی بوٹ، ہاتھ سے بنی پشاوری چپل، لیدر جیکٹ، بیلٹ، والٹ اور بیگ: بھروسہ مند برانڈز کے ساتھ۔',
           hl:'Formal joote, Chelsea boot, haath se bani Peshawari chappal, leather jacket, belt, wallet aur bag: bharosemand brands ke saath.' },
    art:'boot',
    stats:[ { v:'8', l:{ en:'Categories', hi:'कैटेगरी', ur:'کیٹیگری', hl:'Category' } }, { v:'6–12', l:{ en:'UK sizes', hi:'UK साइज़', ur:'UK سائز', hl:'UK size' } }, { v:'7', l:{ en:'Day exchange', hi:'दिन में बदली', ur:'دن میں تبدیلی', hl:'Din mein badli' } } ],
    floats:[ { ic:'star', t:{ en:'Genuine brands', hi:'असली ब्रांड', ur:'اصلی برانڈ', hl:'Genuine brands' } }, { ic:'receipt', t:{ en:'GST bill', hi:'GST बिल', ur:'GST بل', hl:'GST bill' } } ]
  },
  newTitle:{ en:'Fresh off the shelf', hi:'अभी-अभी आया', ur:'ابھی ابھی آیا', hl:'Abhi-abhi aaya' },
  featuredTitle:{ en:'Bestsellers', hi:'सबसे ज़्यादा बिकने वाले', ur:'سب سے زیادہ بکنے والے', hl:'Sabse zyada bikne wale' },
  sizeNote:{ en:'UK sizes', hi:'UK साइज़', ur:'UK سائز', hl:'UK size' },
  offer: { title:{ en:'Festive season offer', hi:'त्योहार का खास ऑफ़र', ur:'تہوار کی خاص آفر', hl:'Tyohaar ka khaas offer' },
           text:{ en:'Special prices on selected formal shoes and Chelsea boots. Visit the store or order on WhatsApp.', hi:'चुनिंदा फ़ॉर्मल जूतों और चेल्सी बूट पर खास कीमत। दुकान पर आएँ या WhatsApp पर ऑर्डर करें।', ur:'منتخب فارمل جوتوں اور چیلسی بوٹ پر خاص قیمت۔ دکان پر آئیں یا WhatsApp پر آرڈر کریں۔', hl:'Chuninda formal joote aur Chelsea boot pe khaas keemat. Dukaan pe aao ya WhatsApp pe order karo.' } },
  brands: ['Hush Puppies','Clarks','Lee Cooper','Woodland','Red Tape'],
  about: {
    title:{ en:'Crafted for the modern gentleman', hi:'आज के जेंटलमैन के लिए', ur:'آج کے جینٹلمین کے لیے', hl:'Aaj ke gentleman ke liye' },
    text:{ en:'Zeeshan Footwear brings together premium international brands and hand-crafted Peshawari chappals under one roof. Try every pair in-store for the perfect fit, get honest advice, and a proper GST bill with every purchase.',
           hi:'ज़ीशान फ़ुटवियर में प्रीमियम इंटरनेशनल ब्रांड और हाथ से बनी पेशावरी चप्पल एक ही छत के नीचे। दुकान पर पहनकर सही फ़िटिंग देखें, सच्ची सलाह पाएँ और हर खरीद पर पक्का GST बिल।',
           ur:'زیشان فٹ ویئر میں پریمیم انٹرنیشنل برانڈ اور ہاتھ سے بنی پشاوری چپل ایک ہی چھت کے نیچے۔ دکان پر پہن کر صحیح فٹنگ دیکھیں، سچا مشورہ لیں اور ہر خریداری پر پکا GST بل۔',
           hl:'Zeeshan Footwear mein premium international brand aur haath se bani Peshawari chappal ek hi chhat ke neeche. Dukaan pe pehen ke sahi fitting dekho, sachchi salah lo aur har khareed pe pakka GST bill.' },
    points:[ { v:'100%', l:{ en:'Genuine products', hi:'असली सामान', ur:'اصلی سامان', hl:'Genuine saaman' } }, { v:'7', l:{ en:'Day easy exchange', hi:'दिन में आसान बदली', ur:'دن میں آسان تبدیلی', hl:'Din mein aasaan badli' } } ],
    art:'shoe'
  },
  categories: [
    { id:'formal',    name:{ en:'Formal shoes', hi:'फ़ॉर्मल जूते', ur:'فارمل جوتے', hl:'Formal joote' },   art:'shoe',   bg:'#3a2a1f', fg:'#d9b36d' },
    { id:'chelsea',   name:{ en:'Chelsea boots', hi:'चेल्सी बूट', ur:'چیلسی بوٹ', hl:'Chelsea boot' },  art:'boot',   bg:'#4a3626', fg:'#e6c48a' },
    { id:'loafers',   name:{ en:'Loafers', hi:'लोफ़र', ur:'لوفر', hl:'Loafer' },                         art:'loafer', bg:'#6b4a2f', fg:'#f1d9b0' },
    { id:'peshawari', name:{ en:'Peshawari', hi:'पेशावरी', ur:'پشاوری', hl:'Peshawari' },                  art:'sandal', bg:'#7a4a24', fg:'#f6dcae' },
    { id:'jackets',   name:{ en:'Jackets', hi:'जैकेट', ur:'جیکٹ', hl:'Jacket' },                          art:'jacket', bg:'#2b302c', fg:'#c9b48a' },
    { id:'belts',     name:{ en:'Belts', hi:'बेल्ट', ur:'بیلٹ', hl:'Belt' },                               art:'belt',   bg:'#5a3a22', fg:'#e8cf9e' },
    { id:'wallets',   name:{ en:'Wallets', hi:'वॉलेट', ur:'والٹ', hl:'Wallet' },                          art:'wallet', bg:'#3d2c22', fg:'#d4b07a' },
    { id:'bags',      name:{ en:'Bags', hi:'बैग', ur:'بیگ', hl:'Bag' },                                   art:'bag',    bg:'#56432f', fg:'#ecd3a5' }
  ],
  /* Products. Add a photo with img:'images/file.jpg' (put the file in zeeshan/images/).
     sizes: available size list · soldOut: sizes currently out · mrp: shown struck-through if higher than price */
  products: [
    { id:'hp-oxford', cat:'formal', brand:'Hush Puppies', name:'Oxford Lace-up', color:'Black', price:4499, mrp:4999, sizes:['6','7','8','9','10','11'], soldOut:['9'], featured:true, specs:{ Article:'HP-8241', Colour:'Black' } },
    { id:'hp-derby', cat:'formal', brand:'Hush Puppies', name:'Derby Classic', color:'Brown', price:4499, sizes:['7','8','9','10'], specs:{ Article:'HP-8250', Colour:'Brown' } },
    { id:'cl-tilden', cat:'formal', brand:'Clarks', name:'Tilden Cap Oxford', color:'Black', price:6999, sizes:['6','7','8','9','10','11','12'], soldOut:['8'], featured:true, isNew:true, specs:{ Article:'CL-2611', Colour:'Black' } },
    { id:'cl-aldric', cat:'formal', brand:'Clarks', name:'Un Aldric Lace', color:'Dark Tan', price:7999, sizes:['7','8','9','10'], isNew:true, specs:{ Article:'CL-2630', Colour:'Dark Tan' } },
    { id:'cl-chelsea', cat:'chelsea', brand:'Clarks', name:'Clarkdale Chelsea', color:'Dark Brown Suede', price:8999, mrp:9999, sizes:['7','8','9','10','11'], featured:true, isNew:true, specs:{ Article:'CL-5102', Colour:'Dark Brown Suede' } },
    { id:'hp-chelsea', cat:'chelsea', brand:'Hush Puppies', name:'Chelsea Boot', color:'Black Leather', price:5999, sizes:['6','7','8','11'], featured:true, specs:{ Article:'HP-9010', Colour:'Black' } },
    { id:'hp-penny', cat:'loafers', brand:'Hush Puppies', name:'Penny Loafer', color:'Tan', price:3999, sizes:['6','7','8','9','10'], isNew:true, specs:{ Article:'HP-7720', Colour:'Tan' } },
    { id:'lc-moc', cat:'loafers', brand:'Lee Cooper', name:'Suede Moccasin', color:'Navy', price:2499, mrp:2799, sizes:['7','8','9','10'], specs:{ Article:'LC-3305', Colour:'Navy' } },
    { id:'pk-classic', cat:'peshawari', brand:'Zeeshan Signature', name:'Classic Peshawari Chappal', color:'Brown Leather', price:1899, sizes:['6','7','8','9','10','11'], featured:true, badge:{ en:'Hand-made', hi:'हाथ से बनी', ur:'ہاتھ سے بنی', hl:'Hand-made' }, specs:{ Article:'PK-101', Colour:'Brown' } },
    { id:'pk-norozi', cat:'peshawari', brand:'Zeeshan Signature', name:'Norozi Peshawari', color:'Black', price:2299, sizes:['6','7','8','9','10','11'], isNew:true, specs:{ Article:'PK-115', Colour:'Black' } },
    { id:'wd-biker', cat:'jackets', brand:'Woodland', name:'Leather Biker Jacket', color:'Black', price:8999, sizes:['M','L','XL'], featured:true, specs:{ Article:'WD-J400', Colour:'Black' } },
    { id:'zs-bomber', cat:'jackets', brand:'Zeeshan Signature', name:'Suede Bomber Jacket', color:'Tan', price:6499, sizes:['S','M','L','XL'], isNew:true, specs:{ Article:'HB-J22', Colour:'Tan' } },
    { id:'hp-belt', cat:'belts', brand:'Hush Puppies', name:'Reversible Leather Belt', color:'Black / Brown', price:1799, sizes:['32','34','36','38','40','42'], specs:{ Article:'HP-B12' } },
    { id:'cl-belt', cat:'belts', brand:'Clarks', name:'Formal Leather Belt', color:'Black', price:2299, sizes:['34','36','38','40'], specs:{ Article:'CL-B05' } },
    { id:'hp-wallet', cat:'wallets', brand:'Hush Puppies', name:'Bi-fold Leather Wallet', color:'Brown', price:1499, featured:true, specs:{ Article:'HP-W33' } },
    { id:'cl-wallet', cat:'wallets', brand:'Clarks', name:'RFID Card Wallet', color:'Black', price:1999, specs:{ Article:'CL-W08' } },
    { id:'zs-laptop', cat:'bags', brand:'Zeeshan Signature', name:'Leather Laptop Bag', color:'Cognac', price:5499, isNew:true, specs:{ Article:'HB-BG7' } },
    { id:'wd-duffel', cat:'bags', brand:'Woodland', name:'Travel Duffel', color:'Olive', price:4299, specs:{ Article:'WD-BG2' } }
  ]
};

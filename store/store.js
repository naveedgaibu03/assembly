/* Shared storefront engine. Each shop provides window.STORE (see zeeshan/config.js, ibrahim/config.js). */
(function(){
const S = window.STORE;
const LANGS = { en:'English', hi:'हिंदी', ur:'اردو', hl:'Hinglish' };
const T = {
en:{home:'Home',shop:'Shop',offers:'Offers',about:'About',visit:'Visit us',cart:'Cart',search:'Search products…',all:'All',shopNow:'Shop the collection',whatsappUs:'Chat on WhatsApp',
 newArrivals:'New arrivals',featured:'Featured',viewAll:'View all',categories:'Shop by category',ourBrands:'Brands we carry',visitStore:'Visit our store',timings:'Store timings',directions:'Get directions',call:'Call us',
 addToCart:'Add to cart',buyWA:'Order on WhatsApp',size:'Size',selectSize:'Select size',pack:'Pack',qty:'Quantity',outOfStock:'Sold out',off:'off',mrp:'MRP',details:'Details',related:'You may also like',
 yourCart:'Your cart',emptyCart:'Your cart is empty',subtotal:'Subtotal',delivery:'Delivery',free:'Free',total:'Total',checkout:'Checkout',continueShopping:'Continue shopping',
 name:'Full name',phone:'Mobile number',address:'Delivery address',deliveryType:'How would you like it?',homeDelivery:'Home delivery',pickup:'Pick up from store',pickupSub:'Ready in 1 hour',
 payment:'Payment',cod:'Cash on delivery',upi:'Pay by UPI',upiSub:'GPay, PhonePe, Paytm',payAtStore:'Pay at store',placeOrder:'Place order',orderPlaced:'Order placed!',orderId:'Order ID',
 payNow:'Pay now with UPI',upiHint:'Or pay to UPI ID',sentWA:'Your order has been sent to us on WhatsApp. We will confirm shortly.',resendWA:'Send order on WhatsApp again',required:'Required',
 items:'items',remove:'Remove',notes:'Notes (optional)',freeAbove:'Free delivery above {amt}',ratesNote:'Wholesale rates change daily. Final price is confirmed on WhatsApp.',moq:'Min. order',
 bulkTitle:'Shop owner? Get today’s rate list',bulkSub:'Retailers and kirana stores get our daily wholesale rate list on WhatsApp.',getRates:'Get rate list',
 language:'Language',rights:'All rights reserved.',sortBy:'Sort',sortPop:'Popular',sortLow:'Price: low to high',sortHigh:'Price: high to low',sortNew:'Newest',results:'{n} products',noResults:'No products found',
 color:'Colour',brand:'Brand',category:'Category',added:'Added to cart',chooseFirst:'Please choose a size first',openNow:'Open now',closedNow:'Closed now',sizeHelp:'Not sure of your size? Visit the store for a perfect fit.',
 genuine:'100% genuine',exchange:'Easy 7-day exchange',gstBill:'GST bill with every order',quickDel:'Fast local delivery',quickLinks:'Quick links',contact:'Contact',orderSummary:'Order summary',
 back:'Back',whatsappOrderTitle:'New order',inStockN:'{n} left',youSave:'You save {amt}',menu:'Menu',payLater:'You can also pay when the order arrives.'},
hi:{home:'होम',shop:'शॉप',offers:'ऑफ़र',about:'हमारे बारे में',visit:'दुकान पर आएँ',cart:'कार्ट',search:'सामान खोजें…',all:'सब',shopNow:'कलेक्शन देखें',whatsappUs:'WhatsApp पर बात करें',
 newArrivals:'नया माल',featured:'खास',viewAll:'सब देखें',categories:'कैटेगरी के हिसाब से',ourBrands:'हमारे ब्रांड',visitStore:'हमारी दुकान पर आएँ',timings:'दुकान का समय',directions:'रास्ता देखें',call:'कॉल करें',
 addToCart:'कार्ट में डालें',buyWA:'WhatsApp पर ऑर्डर करें',size:'साइज़',selectSize:'साइज़ चुनें',pack:'पैक',qty:'मात्रा',outOfStock:'खत्म',off:'छूट',mrp:'MRP',details:'जानकारी',related:'ये भी पसंद आएँगे',
 yourCart:'आपका कार्ट',emptyCart:'आपका कार्ट खाली है',subtotal:'कुल सामान',delivery:'डिलीवरी',free:'मुफ़्त',total:'कुल',checkout:'ऑर्डर करें',continueShopping:'और खरीदारी करें',
 name:'पूरा नाम',phone:'मोबाइल नंबर',address:'डिलीवरी का पता',deliveryType:'सामान कैसे चाहिए?',homeDelivery:'घर पर डिलीवरी',pickup:'दुकान से ले जाएँ',pickupSub:'1 घंटे में तैयार',
 payment:'भुगतान',cod:'डिलीवरी पर कैश',upi:'UPI से भुगतान',upiSub:'GPay, PhonePe, Paytm',payAtStore:'दुकान पर भुगतान',placeOrder:'ऑर्डर पक्का करें',orderPlaced:'ऑर्डर हो गया!',orderId:'ऑर्डर नंबर',
 payNow:'अभी UPI से भुगतान करें',upiHint:'या इस UPI ID पर भेजें',sentWA:'आपका ऑर्डर WhatsApp पर हमें भेज दिया गया है। हम जल्द कन्फ़र्म करेंगे।',resendWA:'WhatsApp पर दोबारा भेजें',required:'ज़रूरी है',
 items:'सामान',remove:'हटाएँ',notes:'नोट (ज़रूरी नहीं)',freeAbove:'{amt} से ऊपर मुफ़्त डिलीवरी',ratesNote:'होलसेल रेट रोज़ बदलते हैं। आखिरी कीमत WhatsApp पर पक्की होगी।',moq:'कम से कम',
 bulkTitle:'दुकानदार हैं? आज की रेट लिस्ट पाएँ',bulkSub:'रिटेलर और किराना दुकानों को रोज़ की होलसेल रेट लिस्ट WhatsApp पर मिलती है।',getRates:'रेट लिस्ट मँगाएँ',
 language:'भाषा',rights:'सर्वाधिकार सुरक्षित।',sortBy:'क्रम',sortPop:'लोकप्रिय',sortLow:'कम कीमत पहले',sortHigh:'ज़्यादा कीमत पहले',sortNew:'नया पहले',results:'{n} सामान',noResults:'कोई सामान नहीं मिला',
 color:'रंग',brand:'ब्रांड',category:'कैटेगरी',added:'कार्ट में डाल दिया',chooseFirst:'पहले साइज़ चुनें',openNow:'अभी खुला है',closedNow:'अभी बंद है',sizeHelp:'साइज़ पता नहीं? सही फ़िटिंग के लिए दुकान पर आएँ।',
 genuine:'100% असली',exchange:'7 दिन में आसान बदली',gstBill:'हर ऑर्डर पर GST बिल',quickDel:'जल्दी लोकल डिलीवरी',quickLinks:'लिंक',contact:'संपर्क',orderSummary:'ऑर्डर की जानकारी',
 back:'वापस',whatsappOrderTitle:'नया ऑर्डर',inStockN:'{n} बचे',youSave:'आपकी बचत {amt}',menu:'मेन्यू',payLater:'आप सामान आने पर भी भुगतान कर सकते हैं।'},
ur:{home:'ہوم',shop:'شاپ',offers:'آفر',about:'ہمارے بارے میں',visit:'دکان پر آئیں',cart:'کارٹ',search:'سامان تلاش کریں…',all:'سب',shopNow:'کلیکشن دیکھیں',whatsappUs:'WhatsApp پر بات کریں',
 newArrivals:'نیا مال',featured:'خاص',viewAll:'سب دیکھیں',categories:'کیٹیگری کے حساب سے',ourBrands:'ہمارے برانڈ',visitStore:'ہماری دکان پر آئیں',timings:'دکان کا وقت',directions:'راستہ دیکھیں',call:'کال کریں',
 addToCart:'کارٹ میں ڈالیں',buyWA:'WhatsApp پر آرڈر کریں',size:'سائز',selectSize:'سائز چُنیں',pack:'پیک',qty:'مقدار',outOfStock:'ختم',off:'رعایت',mrp:'MRP',details:'تفصیل',related:'یہ بھی پسند آئیں گے',
 yourCart:'آپ کا کارٹ',emptyCart:'آپ کا کارٹ خالی ہے',subtotal:'کل سامان',delivery:'ڈیلیوری',free:'مفت',total:'کل',checkout:'آرڈر کریں',continueShopping:'اور خریداری کریں',
 name:'پورا نام',phone:'موبائل نمبر',address:'ڈیلیوری کا پتہ',deliveryType:'سامان کیسے چاہیے؟',homeDelivery:'گھر پر ڈیلیوری',pickup:'دکان سے لے جائیں',pickupSub:'1 گھنٹے میں تیار',
 payment:'ادائیگی',cod:'ڈیلیوری پر کیش',upi:'UPI سے ادائیگی',upiSub:'GPay, PhonePe, Paytm',payAtStore:'دکان پر ادائیگی',placeOrder:'آرڈر پکا کریں',orderPlaced:'آرڈر ہو گیا!',orderId:'آرڈر نمبر',
 payNow:'ابھی UPI سے ادائیگی کریں',upiHint:'یا اس UPI ID پر بھیجیں',sentWA:'آپ کا آرڈر WhatsApp پر ہمیں بھیج دیا گیا ہے۔ ہم جلد تصدیق کریں گے۔',resendWA:'WhatsApp پر دوبارہ بھیجیں',required:'ضروری ہے',
 items:'سامان',remove:'ہٹائیں',notes:'نوٹ (اختیاری)',freeAbove:'{amt} سے اوپر مفت ڈیلیوری',ratesNote:'ہول سیل ریٹ روز بدلتے ہیں۔ آخری قیمت WhatsApp پر پکی ہوگی۔',moq:'کم از کم',
 bulkTitle:'دکاندار ہیں؟ آج کی ریٹ لسٹ لیں',bulkSub:'ریٹیلر اور کریانہ دکانوں کو روز کی ہول سیل ریٹ لسٹ WhatsApp پر ملتی ہے۔',getRates:'ریٹ لسٹ منگوائیں',
 language:'زبان',rights:'جملہ حقوق محفوظ ہیں۔',sortBy:'ترتیب',sortPop:'مقبول',sortLow:'کم قیمت پہلے',sortHigh:'زیادہ قیمت پہلے',sortNew:'نیا پہلے',results:'{n} سامان',noResults:'کوئی سامان نہیں ملا',
 color:'رنگ',brand:'برانڈ',category:'کیٹیگری',added:'کارٹ میں ڈال دیا',chooseFirst:'پہلے سائز چُنیں',openNow:'ابھی کھلا ہے',closedNow:'ابھی بند ہے',sizeHelp:'سائز معلوم نہیں؟ صحیح فٹنگ کے لیے دکان پر آئیں۔',
 genuine:'100% اصلی',exchange:'7 دن میں آسان تبدیلی',gstBill:'ہر آرڈر پر GST بل',quickDel:'جلد لوکل ڈیلیوری',quickLinks:'لنک',contact:'رابطہ',orderSummary:'آرڈر کی تفصیل',
 back:'واپس',whatsappOrderTitle:'نیا آرڈر',inStockN:'{n} باقی',youSave:'آپ کی بچت {amt}',menu:'مینو',payLater:'آپ سامان آنے پر بھی ادائیگی کر سکتے ہیں۔'},
hl:{home:'Home',shop:'Shop',offers:'Offers',about:'Hamare baare mein',visit:'Dukaan pe aayein',cart:'Cart',search:'Saaman dhoondho…',all:'Sab',shopNow:'Collection dekho',whatsappUs:'WhatsApp pe baat karo',
 newArrivals:'Naya maal',featured:'Khaas',viewAll:'Sab dekho',categories:'Category ke hisaab se',ourBrands:'Hamare brand',visitStore:'Hamari dukaan pe aayein',timings:'Dukaan ka time',directions:'Rasta dekho',call:'Call karo',
 addToCart:'Cart mein daalo',buyWA:'WhatsApp pe order karo',size:'Size',selectSize:'Size chuno',pack:'Pack',qty:'Maatra',outOfStock:'Khatam',off:'off',mrp:'MRP',details:'Details',related:'Ye bhi pasand aayenge',
 yourCart:'Aapka cart',emptyCart:'Aapka cart khaali hai',subtotal:'Subtotal',delivery:'Delivery',free:'Free',total:'Kul',checkout:'Order karo',continueShopping:'Aur shopping karo',
 name:'Poora naam',phone:'Mobile number',address:'Delivery ka pata',deliveryType:'Saaman kaise chahiye?',homeDelivery:'Ghar pe delivery',pickup:'Dukaan se le jao',pickupSub:'1 ghante mein ready',
 payment:'Payment',cod:'Cash on delivery',upi:'UPI se payment',upiSub:'GPay, PhonePe, Paytm',payAtStore:'Dukaan pe payment',placeOrder:'Order pakka karo',orderPlaced:'Order ho gaya!',orderId:'Order number',
 payNow:'Abhi UPI se pay karo',upiHint:'Ya is UPI ID pe bhejo',sentWA:'Aapka order WhatsApp pe humein bhej diya gaya hai. Hum jaldi confirm karenge.',resendWA:'WhatsApp pe dobara bhejo',required:'Zaroori hai',
 items:'saaman',remove:'Hatao',notes:'Note (zaroori nahi)',freeAbove:'{amt} se upar free delivery',ratesNote:'Wholesale rate roz badalte hain. Final price WhatsApp pe confirm hogi.',moq:'Kam se kam',
 bulkTitle:'Dukaandaar ho? Aaj ki rate list lo',bulkSub:'Retailer aur kirana dukaanon ko roz ki wholesale rate list WhatsApp pe milti hai.',getRates:'Rate list mangao',
 language:'Bhasha',rights:'All rights reserved.',sortBy:'Sort',sortPop:'Popular',sortLow:'Kam price pehle',sortHigh:'Zyada price pehle',sortNew:'Naya pehle',results:'{n} products',noResults:'Koi product nahi mila',
 color:'Colour',brand:'Brand',category:'Category',added:'Cart mein daal diya',chooseFirst:'Pehle size chuno',openNow:'Abhi khula hai',closedNow:'Abhi band hai',sizeHelp:'Size pata nahi? Perfect fitting ke liye dukaan pe aao.',
 genuine:'100% genuine',exchange:'7 din mein aasaan badli',gstBill:'Har order pe GST bill',quickDel:'Jaldi local delivery',quickLinks:'Links',contact:'Contact',orderSummary:'Order summary',
 back:'Wapas',whatsappOrderTitle:'Naya order',inStockN:'{n} bache',youSave:'Aapki bachat {amt}',menu:'Menu',payLater:'Aap saaman aane pe bhi pay kar sakte ho.'}
};
const IC = {
 bag:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', x:'<path d="M18 6 6 18M6 6l12 12"/>', search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>', plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', check:'<path d="M20 6 9 17l-5-5"/>',
 wa:'<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0zm0 0a5 5 0 0 0 5 5m0 0h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
 phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
 pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>', clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>', swap:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
 receipt:'<path d="M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22z"/><path d="M9 7h6M9 11h6M9 15h4"/>', truck:'<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
 star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>', tag:'<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>', leaf:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/>',
 box:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>', percent:'<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>'
};
const ART = {
 shoe:'<path d="M6 40c0-5 2-12 4-16 6 1 10 4 14 8 8 2 18 3 26 5 6 1 9 4 9 8v3H6z"/><path d="M6 46h53M22 31l-3 6M28 33l-3 5M34 34l-2 5"/>',
 boot:'<path d="M16 8h18v24c6 2 14 4 20 6 4 1 6 4 6 7v3H12V20c0-6 2-12 4-12z"/><path d="M12 48h48"/><path d="M22 14c1 6 5 10 12 11"/>',
 loafer:'<path d="M6 42c2-8 8-12 16-12 10 0 22 4 30 6 5 1 7 4 7 7v2H6z"/><path d="M6 45h53M22 34c4 3 12 4 18 3M28 37h8"/>',
 sandal:'<path d="M6 44c0-4 3-6 8-6h36c5 0 8 2 8 6v2H6z"/><path d="M18 38c2-8 8-12 14-12s10 4 12 12M24 38c1-5 4-8 8-8M12 38l5-6"/>',
 jacket:'<path d="M22 8 10 14 6 30l6 2v24h40V32l6-2-4-16-12-6c-2 4-6 6-10 6s-8-2-10-6z"/><path d="M32 14v42M24 36h5M35 36h5"/>',
 belt:'<rect x="4" y="26" width="56" height="12" rx="3"/><rect x="38" y="22" width="14" height="20" rx="2"/><path d="M45 32h-9M14 32h.01M20 32h.01M26 32h.01"/>',
 wallet:'<rect x="8" y="16" width="48" height="34" rx="5"/><path d="M8 24h48M44 34h12v8H44a4 4 0 0 1 0-8z"/>',
 bag:'<rect x="8" y="22" width="48" height="32" rx="5"/><path d="M24 22v-6a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6M8 34h48M30 34v4h4v-4"/>',
 sack:'<path d="M20 12h24l4 8c4 9 4 27 0 36H16c-4-9-4-27 0-36z"/><path d="M20 12c4 3 20 3 24 0M24 34h16M26 41h12"/>',
 bowl:'<path d="M8 30h48c0 14-10 22-24 22S8 44 8 30z"/><path d="M14 30c2-6 8-9 18-9s16 3 18 9"/><circle cx="24" cy="25" r="1.6"/><circle cx="32" cy="23" r="1.6"/><circle cx="40" cy="25" r="1.6"/><circle cx="28" cy="27" r="1.6"/><circle cx="36" cy="27" r="1.6"/>',
 bottle:'<path d="M28 6h8v8l5 7v33a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4V21l5-7z"/><path d="M23 30h18v14H23z"/>',
 soap:'<rect x="8" y="24" width="48" height="24" rx="11"/><path d="M18 33c4-2 8 2 12 0s8-2 12 0"/><circle cx="48" cy="15" r="3.5"/><circle cx="39" cy="11" r="2.2"/><circle cx="54" cy="8" r="1.6"/>',
 box:'<path d="M14 18h36v38H14z"/><path d="M14 18l6-8h24l6 8M22 30h20v14H22z"/>',
 jar:'<rect x="18" y="18" width="28" height="38" rx="5"/><path d="M20 10h24v8H20zM18 30h28"/>',
 packet:'<path d="M16 12h32l-2 44H18z"/><path d="M16 12l4-4h24l4 4M24 28h16v10H24z"/>',
 drop:'<path d="M32 6c10 14 18 24 18 34a18 18 0 0 1-36 0c0-10 8-20 18-34z"/><path d="M24 40a8 8 0 0 0 8 8"/>'
};
const icon = (n, s=20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||''}</svg>`;
const art = (n, cls='') => `<svg class="${cls}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[n]||ART.box}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
let lang = 'en';
try{ lang = localStorage.getItem('lang-'+S.id) || (navigator.language||'').slice(0,2); }catch(e){}
if(!T[lang]) lang = 'en';
const t = (k, v) => { let s = T[lang][k] ?? T.en[k] ?? k; if(v) for(const x in v) s = s.replace('{'+x+'}', v[x]); return s; };
const L = v => v && typeof v === 'object' && !Array.isArray(v) ? (v[lang] ?? v.en ?? '') : (v ?? '');
const prod = id => S.products.find(p => p.id === id);
const cat = id => S.categories.find(c => c.id === id);
const media = (p, big) => p.img ? `<img src="${esc(p.img)}" alt="${esc(L(p.name))}" loading="lazy">` : art(p.art || cat(p.cat)?.art, big ? 'big' : '');
const tint = p => { const c = cat(p.cat); return `background:${c?.bg || 'var(--soft)'};color:${c?.fg || 'var(--accent)'}`; };
const isWholesale = S.type === 'wholesale';
const variants = p => isWholesale ? (p.packs||[]).map(x => ({ k:x.label, price:x.price, mrp:x.mrp, out:x.out })) : (p.sizes||['—']).map(s => ({ k:s, price:p.price, mrp:p.mrp, out:(p.soldOut||[]).includes(s) }));
const fromPrice = p => Math.min(...variants(p).map(v => v.price));
const allOut = p => variants(p).every(v => v.out);
const waLink = text => `https://wa.me/${String(S.whatsapp||'').replace(/\D/g,'')}?text=${encodeURIComponent(text)}`;
function toast(msg){ const el = $('#toast'); el.innerHTML = icon('check',18) + esc(msg); el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }

/* ---------- cart ---------- */
const CK = 'cart-' + S.id, OK = 'orders-' + S.id;
let cart = []; try{ cart = JSON.parse(localStorage.getItem(CK)) || []; }catch(e){}
const saveCart = () => { try{ localStorage.setItem(CK, JSON.stringify(cart)); }catch(e){} updateBadge(); };
const lineFor = l => { const p = prod(l.id); if(!p) return null; const v = variants(p).find(x => x.k === l.v) || variants(p)[0]; return { p, v, qty:l.qty, total:v.price*l.qty }; };
const cartLines = () => cart.map(lineFor).filter(Boolean);
const cartSub = () => cartLines().reduce((s,l) => s + l.total, 0);
const deliveryFee = (sub, type) => type === 'pickup' || !S.delivery ? 0 : (S.delivery.freeAbove && sub >= S.delivery.freeAbove ? 0 : (S.delivery.fee||0));
function addToCart(id, v, qty=1){ const ex = cart.find(l => l.id === id && l.v === v); if(ex) ex.qty += qty; else cart.push({ id, v, qty }); saveCart(); toast(t('added')); }
function updateBadge(){ const n = cart.reduce((s,l) => s + l.qty, 0); document.querySelectorAll('.cart-n').forEach(b => { b.textContent = n; b.style.display = n ? '' : 'none'; }); }

/* ---------- layout ---------- */
function header(){
  const route = location.hash.split('/')[1] || '';
  return `<header class="hdr" id="hdr"><div class="container">
    <a class="logo" href="#/"><span class="mark">${esc(S.mark || S.name[0])}</span><span>${esc(S.name)}</span></a>
    <nav class="nav"><a href="#/" class="${!route?'on':''}">${t('home')}</a><a href="#/shop" class="${route==='shop'||route==='p'?'on':''}">${t('shop')}</a><a href="#/#offers">${t('offers')}</a><a href="#/#about">${t('about')}</a><a href="#/#visit">${t('visit')}</a></nav>
    <div class="hdr-act">
      <select class="lang-sel" aria-label="${t('language')}" onchange="SF.setLang(this.value)">${Object.entries(LANGS).map(([k,v]) => `<option value="${k}" ${k===lang?'selected':''}>${v}</option>`).join('')}</select>
      <button class="ibtn" onclick="SF.openCart()" aria-label="${t('cart')}">${icon('bag')}<span class="badge cart-n">0</span></button>
      <button class="ibtn menu-btn" onclick="SF.menu(true)" aria-label="${t('menu')}">${icon('menu')}</button>
    </div></div></header>
  <div class="mnav" id="mnav"><div class="row" style="justify-content:space-between;margin-bottom:20px"><span class="logo"><span class="mark">${esc(S.mark || S.name[0])}</span>${esc(S.name)}</span><button class="ibtn" style="color:#fff" onclick="SF.menu(false)">${icon('x')}</button></div>
    <a href="#/" onclick="SF.menu(false)">${t('home')}</a><a href="#/shop" onclick="SF.menu(false)">${t('shop')}</a><a href="#/#offers" onclick="SF.menu(false)">${t('offers')}</a><a href="#/#about" onclick="SF.menu(false)">${t('about')}</a><a href="#/#visit" onclick="SF.menu(false)">${t('visit')}</a>
    <a class="btn wa" style="margin-top:20px;font-family:var(--body);font-size:16px;border:0" href="${waLink(S.waGreeting ? L(S.waGreeting) : 'Hi '+S.name)}" target="_blank" rel="noopener">${icon('wa')} ${t('whatsappUs')}</a></div>`;
}
function footer(){
  return `<footer><div class="container"><div class="cols">
    <div><div class="logo"><span class="mark">${esc(S.mark || S.name[0])}</span>${esc(S.name)}</div><p style="max-width:380px;margin:0">${esc(L(S.tagline))}</p></div>
    <div><h4>${t('quickLinks')}</h4><a href="#/shop">${t('shop')}</a>${S.categories.slice(0,5).map(c => `<a href="#/shop/${c.id}">${esc(L(c.name))}</a>`).join('')}</div>
    <div><h4>${t('contact')}</h4>${S.address?`<a href="${mapsLink()}" target="_blank" rel="noopener">${esc(S.address)}</a>`:''}${S.phone?`<a href="tel:${esc(S.phone)}">${esc(S.phone)}</a>`:''}<a href="${waLink('Hi '+S.name)}" target="_blank" rel="noopener">WhatsApp</a>${S.email?`<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`:''}</div>
  </div><div class="bottom"><span>© ${new Date().getFullYear()} ${esc(S.name)}. ${t('rights')}</span>${S.gstin?`<span>GSTIN ${esc(S.gstin)}</span>`:''}</div></div></footer>
  <a class="wa-float" href="${waLink(S.waGreeting ? L(S.waGreeting) : 'Hi '+S.name)}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('wa',28)}</a>`;
}
const mapsLink = () => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(S.mapQuery || (S.name + ' ' + (S.address||'')));
function card(p){
  const vs = variants(p), from = fromPrice(p), v0 = vs.find(v => v.price === from), out = allOut(p);
  const off = v0.mrp && v0.mrp > v0.price ? Math.round((1 - v0.price/v0.mrp)*100) : 0;
  return `<a class="card reveal" href="#/p/${p.id}"><div class="media" style="${tint(p)}">${media(p)}${out?`<span class="tag out">${t('outOfStock')}</span>`:off?`<span class="tag sale">${off}% ${t('off')}</span>`:p.badge?`<span class="tag">${esc(L(p.badge))}</span>`:''}</div>
    <div class="body">${p.brand?`<span class="brand">${esc(p.brand)}</span>`:''}<span class="title">${esc(L(p.name))}</span>${p.sub||p.color?`<span class="sub">${esc(L(p.sub)||p.color)}</span>`:''}
    <div class="price">${isWholesale && vs.length > 1 ? `<span class="muted" style="font-size:13px">${esc(v0.k)}</span>` : ''}<b>${money(from)}</b>${v0.mrp && v0.mrp > v0.price ? `<s>${money(v0.mrp)}</s>` : ''}</div>
    ${!isWholesale && vs.length > 1 ? `<div class="chipset">${vs.map(v => `<span class="${v.out?'x':''}">${esc(v.k)}</span>`).join('')}</div>` : isWholesale ? `<div class="chipset">${vs.map(v => `<span class="${v.out?'x':''}">${esc(v.k)}</span>`).join('')}</div>` : ''}</div></a>`;
}

/* ---------- pages ---------- */
function home(){
  const H = S.hero, featured = S.products.filter(p => p.featured).slice(0,8), news = S.products.filter(p => p.isNew).slice(0,8);
  const trust = S.trust || [{ic:'shield',k:'genuine'},{ic:'swap',k:'exchange'},{ic:'receipt',k:'gstBill'},{ic:'truck',k:'quickDel'}];
  return `<section class="hero"><div class="container">
      <div><span class="eyebrow">${esc(L(H.eyebrow))}</span><h1>${L(H.title)}</h1><p class="lead">${esc(L(H.lead))}</p>
        <div class="ctas"><a class="btn light" href="#/shop">${t('shopNow')} ${icon('arrow',18)}</a><a class="btn ghost" href="${waLink(S.waGreeting ? L(S.waGreeting) : 'Hi '+S.name)}" target="_blank" rel="noopener">${icon('wa',18)} ${t('whatsappUs')}</a></div>
        ${H.stats ? `<div class="hero-stats">${H.stats.map(s => `<div><b>${esc(s.v)}</b><span>${esc(L(s.l))}</span></div>`).join('')}</div>` : ''}</div>
      <div class="hero-art"><div class="ring"></div><div class="ring r2"></div><div class="disc"></div>${art(H.art,'big')}
        ${H.floats ? H.floats.map((f,i) => `<div class="float f${i+1}">${icon(f.ic,16)} ${esc(L(f.t))}</div>`).join('') : ''}</div>
    </div></section>
  <div class="trust"><div class="container">${trust.map(x => `<div class="t"><i>${icon(x.ic,22)}</i><div><b>${esc(x.k ? t(x.k) : L(x.title))}</b>${x.sub?`<span>${esc(L(x.sub))}</span>`:''}</div></div>`).join('')}</div></div>
  <section class="sec"><div class="container">
    <div class="sec-head reveal"><div><span class="eyebrow">${esc(S.name)}</span><h2>${t('categories')}</h2></div><a class="link-arrow" href="#/shop">${t('viewAll')} ${icon('arrow',18)}</a></div>
    <div class="cats" style="--catcols:${Math.min(S.categories.length,4)}">${S.categories.map(c => `<a class="cat reveal" href="#/shop/${c.id}" style="background:${c.bg};color:${c.fg}"><div class="art">${art(c.art)}</div><b style="color:#fff">${esc(L(c.name))}</b><span style="color:#fff">${S.products.filter(p => p.cat === c.id).length} ${t('items')}</span></a>`).join('')}</div>
  </div></section>
  ${news.length ? `<section class="sec" style="padding-top:0"><div class="container"><div class="sec-head reveal"><div><span class="eyebrow">${t('newArrivals')}</span><h2>${esc(L(S.newTitle)) || t('newArrivals')}</h2></div><a class="link-arrow" href="#/shop">${t('viewAll')} ${icon('arrow',18)}</a></div><div class="grid">${news.map(card).join('')}</div></div></section>` : ''}
  ${S.offer ? `<section class="sec" id="offers" style="padding-top:0"><div class="container"><div class="offer reveal"><div><span class="eyebrow" style="color:var(--accent2)">${t('offers')}</span><h2 style="margin-top:8px">${esc(L(S.offer.title))}</h2><p>${esc(L(S.offer.text))}</p>${S.offer.code?`<span class="code">${esc(S.offer.code)}</span>`:''}</div>
    <a class="btn light" href="${isWholesale ? waLink(L(S.offer.wa) || t('getRates')) : '#/shop'}" ${isWholesale?'target="_blank" rel="noopener"':''}>${isWholesale ? icon('wa',18)+' '+t('getRates') : t('shopNow')+' '+icon('arrow',18)}</a></div></div></section>` : ''}
  ${featured.length ? `<section class="sec" style="padding-top:0"><div class="container"><div class="sec-head reveal"><div><span class="eyebrow">${t('featured')}</span><h2>${esc(L(S.featuredTitle)) || t('featured')}</h2></div><a class="link-arrow" href="#/shop">${t('viewAll')} ${icon('arrow',18)}</a></div><div class="grid">${featured.map(card).join('')}</div></div></section>` : ''}
  ${S.brands?.length ? `<section class="sec" style="padding-top:0"><div class="container"><div class="sec-head reveal" style="justify-content:center;text-align:center"><div><span class="eyebrow">${t('ourBrands')}</span></div></div><div class="brands reveal">${S.brands.map(b => `<span>${esc(b)}</span>`).join('')}</div></div></section>` : ''}
  <section class="sec" id="about" style="background:var(--surface);border-block:1px solid var(--line)"><div class="container about">
    <div class="reveal"><span class="eyebrow">${t('about')}</span><h2 style="font-size:clamp(28px,4vw,42px);margin:8px 0 16px">${esc(L(S.about.title))}</h2><p>${esc(L(S.about.text))}</p>
      ${S.about.points ? `<div class="pts">${S.about.points.map(x => `<div><b>${esc(x.v)}</b><span class="muted">${esc(L(x.l))}</span></div>`).join('')}</div>` : ''}</div>
    <div class="reveal" style="border-radius:28px;aspect-ratio:1/1;background:var(--hero);display:grid;place-items:center;color:var(--accent2);position:relative;overflow:hidden">${art(S.about.art || S.hero.art, '')}<style>#about .about>div:last-child svg{width:55%;height:55%}</style></div>
  </div></section>
  <section class="sec" id="visit"><div class="container">
    <div class="sec-head reveal"><div><span class="eyebrow">${t('visit')}</span><h2>${t('visitStore')}</h2></div></div>
    <div class="visit">${visitCard()}<div class="map reveal">${S.address || S.mapQuery ? `<iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Map" src="https://maps.google.com/maps?q=${encodeURIComponent(S.mapQuery || S.name+' '+S.address)}&z=15&output=embed"></iframe>` : `<div class="empty">${icon('pin',28)}</div>`}</div></div>
  </div></section>`;
}
function openStatus(){
  if(!S.hours) return '';
  const d = new Date(), day = d.getDay(), h = S.hours.find(x => x.days.includes(day));
  if(!h || !h.open) return `<span style="color:var(--bad);font-weight:700">● ${t('closedNow')}</span>`;
  const m = d.getHours()*60 + d.getMinutes(), [oh,om] = h.open.split(':').map(Number), [ch,cm] = h.close.split(':').map(Number);
  return m >= oh*60+om && m < ch*60+cm ? `<span style="color:var(--ok);font-weight:700">● ${t('openNow')}</span>` : `<span style="color:var(--bad);font-weight:700">● ${t('closedNow')}</span>`;
}
function visitCard(){
  return `<div class="vcard reveal"><h3>${esc(S.name)}</h3>
    ${S.address?`<div class="vline"><i>${icon('pin')}</i><div>${esc(S.address)}</div></div>`:''}
    ${S.hours?`<div class="vline"><i>${icon('clock')}</i><div class="grow"><div style="margin-bottom:6px">${openStatus()}</div><table class="hours">${S.hours.map(h => `<tr><td>${esc(L(h.label))}</td><td>${h.open?h.open+' – '+h.close:'—'}</td></tr>`).join('')}</table></div></div>`:''}
    ${S.phone?`<div class="vline"><i>${icon('phone')}</i><a href="tel:${esc(S.phone)}">${esc(S.phone)}</a></div>`:''}
    <div class="row" style="flex-wrap:wrap;margin-top:18px"><a class="btn sm" href="${mapsLink()}" target="_blank" rel="noopener">${icon('pin',16)} ${t('directions')}</a>${S.phone?`<a class="btn sm ghost" href="tel:${esc(S.phone)}">${icon('phone',16)} ${t('call')}</a>`:''}<a class="btn sm wa" href="${waLink('Hi '+S.name)}" target="_blank" rel="noopener">${icon('wa',16)} WhatsApp</a></div></div>`;
}
let shopState = { q:'', sort:'pop', brand:'', size:'' };
function shop(catId){
  const c = catId ? cat(catId) : null;
  const brands = [...new Set(S.products.filter(p => !catId || p.cat === catId).map(p => p.brand).filter(Boolean))];
  const sizes = isWholesale ? [] : [...new Set(S.products.filter(p => !catId || p.cat === catId).flatMap(p => p.sizes||[]))].filter(s => s !== '—');
  return `<div class="container"><div class="page-head"><div class="crumbs"><a href="#/">${t('home')}</a> / ${c ? `<a href="#/shop">${t('shop')}</a> / ${esc(L(c.name))}` : t('shop')}</div><h1>${c ? esc(L(c.name)) : t('shop')}</h1></div>
    <div class="pills" style="margin-top:14px"><button class="${!catId?'on':''}" onclick="location.hash='#/shop'">${t('all')}</button>${S.categories.map(x => `<button class="${catId===x.id?'on':''}" onclick="location.hash='#/shop/${x.id}'">${esc(L(x.name))}</button>`).join('')}</div>
    <div class="toolbar"><div class="search">${icon('search',18)}<input id="q" placeholder="${t('search')}" value="${esc(shopState.q)}" oninput="SF.filter('q',this.value)"></div>
      ${brands.length > 1 ? `<select class="sel" onchange="SF.filter('brand',this.value)"><option value="">${t('brand')}: ${t('all')}</option>${brands.map(b => `<option ${shopState.brand===b?'selected':''}>${esc(b)}</option>`).join('')}</select>` : ''}
      ${sizes.length ? `<select class="sel" onchange="SF.filter('size',this.value)"><option value="">${t('size')}: ${t('all')}</option>${sizes.map(s => `<option ${shopState.size===s?'selected':''}>${esc(s)}</option>`).join('')}</select>` : ''}
      <select class="sel" onchange="SF.filter('sort',this.value)">${['pop','new','low','high'].map(k => `<option value="${k}" ${shopState.sort===k?'selected':''}>${t({pop:'sortPop',new:'sortNew',low:'sortLow',high:'sortHigh'}[k])}</option>`).join('')}</select></div>
    ${isWholesale ? `<div class="note">${icon('info',18)}<span>${t('ratesNote')}</span></div>` : ''}
    <p class="muted" id="cnt" style="margin:14px 0"></p><div class="grid" id="grid" style="margin-bottom:60px"></div></div>`;
}
function renderGrid(catId){
  const q = shopState.q.toLowerCase().trim();
  let list = S.products.filter(p => (!catId || p.cat === catId) && (!shopState.brand || p.brand === shopState.brand) && (!shopState.size || ((p.sizes||[]).includes(shopState.size) && !(p.soldOut||[]).includes(shopState.size)))
    && (!q || [L(p.name), p.brand, p.color, L(p.sub), L(cat(p.cat)?.name), ...(p.tags||[])].join(' ').toLowerCase().includes(q)));
  if(shopState.sort === 'low') list.sort((a,b) => fromPrice(a) - fromPrice(b));
  else if(shopState.sort === 'high') list.sort((a,b) => fromPrice(b) - fromPrice(a));
  else if(shopState.sort === 'new') list.sort((a,b) => (b.isNew?1:0) - (a.isNew?1:0));
  else list.sort((a,b) => (allOut(a)?1:0) - (allOut(b)?1:0) || (b.featured?1:0) - (a.featured?1:0));
  $('#cnt').textContent = t('results', { n:list.length });
  $('#grid').innerHTML = list.length ? list.map(card).join('') : `<div class="empty" style="grid-column:1/-1"><i>${icon('search',28)}</i>${t('noResults')}</div>`;
  reveal();
}
let sel = { v:null, qty:1 };
function product(id){
  const p = prod(id); if(!p) return `<div class="container empty">${t('noResults')}</div>`;
  const vs = variants(p);
  if(!sel.v || !vs.find(v => v.k === sel.v && !v.out)) sel.v = (isWholesale || vs.length === 1) ? (vs.find(v => !v.out)||vs[0]).k : null;
  const cur = vs.find(v => v.k === sel.v) || vs.find(v => !v.out) || vs[0];
  const off = cur.mrp && cur.mrp > cur.price ? Math.round((1 - cur.price/cur.mrp)*100) : 0;
  const c = cat(p.cat), related = S.products.filter(x => x.cat === p.cat && x.id !== p.id).slice(0,4);
  const needSize = !isWholesale && vs.length > 1;
  return `<div class="container"><div class="crumbs" style="margin-top:22px"><a href="#/">${t('home')}</a> / <a href="#/shop/${p.cat}">${esc(L(c?.name))}</a> / ${esc(L(p.name))}</div>
    <div class="pdp"><div class="gallery" style="${tint(p)}">${media(p, true)}${off?`<span class="tag sale" style="position:absolute;top:18px;inset-inline-start:18px;background:var(--bad);color:#fff;font-weight:800;font-size:12px;padding:6px 12px;border-radius:999px">${off}% ${t('off')}</span>`:''}</div>
      <div>${p.brand?`<span class="eyebrow">${esc(p.brand)}</span>`:''}<h1>${esc(L(p.name))}</h1>${p.color||p.sub?`<div class="muted">${esc(p.color || L(p.sub))}</div>`:''}
        <div class="price" style="margin-top:14px"><b id="pp">${money(cur.price)}</b>${cur.mrp && cur.mrp > cur.price ? `<s>${t('mrp')} ${money(cur.mrp)}</s><span class="off">${t('youSave',{amt:money(cur.mrp-cur.price)})}</span>` : ''}</div>
        ${!isWholesale ? `<div class="muted" style="font-size:13px">${t('gstBill')}</div>` : ''}
        ${vs.length > 1 || isWholesale ? `<div class="opt-h"><span>${isWholesale ? t('pack') : t('selectSize')}</span>${!isWholesale && S.sizeNote ? `<span class="muted" style="font-weight:500;font-size:13px">${esc(L(S.sizeNote))}</span>` : ''}</div>
          <div class="opts">${vs.map(v => `<button class="${sel.v===v.k?'on':''}" ${v.out?'disabled':''} onclick="SF.pick('${esc(v.k)}')">${esc(v.k)}${isWholesale?`<small>${money(v.price)}</small>`:''}</button>`).join('')}</div>` : ''}
        <div class="opt-h"><span>${t('qty')}</span>${isWholesale && p.moq ? `<span class="muted" style="font-weight:500;font-size:13px">${t('moq')}: ${esc(p.moq)}</span>` : ''}</div>
        <div class="qty"><button onclick="SF.q(-1)" aria-label="-">${icon('minus',18)}</button><span id="qn">${sel.qty}</span><button onclick="SF.q(1)" aria-label="+">${icon('plus',18)}</button></div>
        <div class="buy"><button class="btn dark" ${allOut(p)?'disabled':''} onclick="SF.add('${p.id}',${needSize})">${icon('bag',18)} ${t('addToCart')}</button><button class="btn wa" ${allOut(p)?'disabled':''} onclick="SF.waBuy('${p.id}',${needSize})">${icon('wa',18)} ${t('buyWA')}</button></div>
        ${isWholesale ? `<div class="note">${icon('info',18)}<span>${t('ratesNote')}</span></div>` : S.sizeHelp !== false ? `<div class="note">${icon('info',18)}<span>${t('sizeHelp')}</span></div>` : ''}
        <div class="perks">${(isWholesale ? ['truck','receipt','shield'] : ['shield','swap','truck']).map((ic,i) => `<div><i>${icon(ic,18)}</i>${t((isWholesale ? ['quickDel','gstBill','genuine'] : ['genuine','exchange','quickDel'])[i])}</div>`).join('')}</div>
        ${p.specs ? `<div class="specs">${Object.entries(p.specs).map(([k,v]) => `<div><span>${esc(k)}</span><span>${esc(L(v))}</span></div>`).join('')}</div>` : ''}
        ${p.desc ? `<p style="color:var(--ink2);margin-top:20px">${esc(L(p.desc))}</p>` : ''}
      </div></div>
    ${related.length ? `<section class="sec" style="padding-top:20px"><div class="sec-head"><h2>${t('related')}</h2></div><div class="grid">${related.map(card).join('')}</div></section>` : ''}</div>`;
}
function cartDrawer(){
  const lines = cartLines(), sub = cartSub(), fee = deliveryFee(sub, 'home');
  $('#drawer').innerHTML = `<div class="dh"><h3>${t('yourCart')}</h3><button class="ibtn" onclick="SF.closeCart()" aria-label="close">${icon('x')}</button></div>
    <div class="db">${lines.length ? lines.map((l,i) => `<div class="ci"><a class="m" href="#/p/${l.p.id}" onclick="SF.closeCart()" style="${tint(l.p)}">${media(l.p)}</a>
      <div class="grow"><div class="row" style="align-items:flex-start;gap:8px"><div class="grow">${l.p.brand?`<div class="eyebrow" style="font-size:10.5px">${esc(l.p.brand)}</div>`:''}<div style="font-weight:600">${esc(L(l.p.name))}</div><div class="muted" style="font-size:13px">${l.v.k!=='—'?(isWholesale?t('pack'):t('size'))+': '+esc(l.v.k):''}</div></div><b class="num">${money(l.total)}</b></div>
        <div class="row" style="margin-top:8px;justify-content:space-between"><div class="qty"><button onclick="SF.cq(${i},-1)">${icon('minus',16)}</button><span>${l.qty}</span><button onclick="SF.cq(${i},1)">${icon('plus',16)}</button></div><button class="rm" onclick="SF.cq(${i},-999)">${t('remove')}</button></div></div></div>`).join('')
      : `<div class="empty"><i>${icon('bag',28)}</i>${t('emptyCart')}<div style="margin-top:16px"><a class="btn sm" href="#/shop" onclick="SF.closeCart()">${t('shopNow')}</a></div></div>`}</div>
    ${lines.length ? `<div class="df"><div class="sum"><span class="muted">${t('subtotal')}</span><b class="num">${money(sub)}</b></div>
      ${S.delivery ? `<div class="sum"><span class="muted">${t('delivery')}</span><span class="num">${fee ? money(fee) : t('free')}</span></div>${S.delivery.freeAbove && sub < S.delivery.freeAbove ? `<div class="muted" style="font-size:13px">${t('freeAbove',{amt:money(S.delivery.freeAbove)})}</div>` : ''}` : ''}
      <div class="sum total"><span>${t('total')}</span><b>${money(sub + fee)}</b></div>
      <a class="btn block" style="margin-top:14px" href="#/checkout" onclick="SF.closeCart()">${t('checkout')} ${icon('arrow',18)}</a></div>` : ''}`;
}
let co = { name:'', phone:'', address:'', type:'home', pay:'cod', notes:'' };
try{ Object.assign(co, JSON.parse(localStorage.getItem('co-'+S.id)) || {}); }catch(e){}
function checkout(){
  const lines = cartLines();
  if(!lines.length) return `<div class="container"><div class="empty" style="padding:100px 20px"><i>${icon('bag',28)}</i>${t('emptyCart')}<div style="margin-top:16px"><a class="btn" href="#/shop">${t('shopNow')}</a></div></div></div>`;
  const sub = cartSub(), fee = deliveryFee(sub, co.type);
  const payOpts = [['cod', co.type === 'pickup' ? t('payAtStore') : t('cod'), ''], ...(S.upi ? [['upi', t('upi'), t('upiSub')]] : [])];
  return `<div class="container"><div class="page-head"><div class="crumbs"><a href="#/">${t('home')}</a> / ${t('checkout')}</div><h1>${t('checkout')}</h1></div>
    <div class="co"><div class="panel">
      <label class="f">${t('name')} *</label><input class="inp" id="c_name" value="${esc(co.name)}" autocomplete="name"><div class="err" id="e_name"></div>
      <label class="f">${t('phone')} *</label><input class="inp" id="c_phone" inputmode="tel" value="${esc(co.phone)}" autocomplete="tel"><div class="err" id="e_phone"></div>
      <label class="f">${t('deliveryType')}</label>
      <div class="choice">${[['home', t('homeDelivery'), S.delivery?.note ? L(S.delivery.note) : ''], ['pickup', t('pickup'), t('pickupSub')]].map(([k,l,s]) => `<label><input type="radio" name="dt" value="${k}" ${co.type===k?'checked':''} onchange="SF.co('type','${k}')"><span class="grow"><b>${l}</b>${s?`<small>${esc(s)}</small>`:''}</span></label>`).join('')}</div>
      ${co.type === 'home' ? `<label class="f">${t('address')} *</label><textarea class="inp" id="c_addr" autocomplete="street-address">${esc(co.address)}</textarea><div class="err" id="e_addr"></div>` : ''}
      <label class="f">${t('payment')}</label>
      <div class="choice">${payOpts.map(([k,l,s]) => `<label><input type="radio" name="pm" value="${k}" ${co.pay===k?'checked':''} onchange="SF.co('pay','${k}')"><span class="grow"><b>${l}</b>${s?`<small>${s}</small>`:''}</span></label>`).join('')}</div>
      <label class="f">${t('notes')}</label><input class="inp" id="c_notes" value="${esc(co.notes)}">
    </div>
    <div class="panel summary"><h3>${t('orderSummary')}</h3>
      ${lines.map(l => `<div class="ci" style="padding:12px 0"><div class="m" style="width:58px;height:58px;${tint(l.p)}">${media(l.p)}</div><div class="grow"><div style="font-weight:600;font-size:14.5px">${esc(l.p.brand ? l.p.brand+' ' : '')}${esc(L(l.p.name))}</div><div class="muted" style="font-size:13px">${l.v.k!=='—'?esc(l.v.k)+' · ':''}× ${l.qty}</div></div><b class="num">${money(l.total)}</b></div>`).join('')}
      <div style="margin-top:12px"><div class="sum"><span class="muted">${t('subtotal')}</span><b class="num">${money(sub)}</b></div>
      ${S.delivery ? `<div class="sum"><span class="muted">${t('delivery')}</span><span class="num">${fee ? money(fee) : t('free')}</span></div>` : ''}
      <div class="sum total"><span>${t('total')}</span><b>${money(sub + fee)}</b></div></div>
      ${isWholesale ? `<div class="note">${icon('info',18)}<span>${t('ratesNote')}</span></div>` : ''}
      <button class="btn block wa" style="margin-top:16px" onclick="SF.place()">${icon('wa',18)} ${t('placeOrder')}</button>
    </div></div></div>`;
}
function orderText(o){
  let s = `*${t('whatsappOrderTitle')} #${o.id}* — ${S.name}\n\n👤 ${o.name}\n📞 ${o.phone}\n${o.type === 'pickup' ? '🏬 ' + T.en.pickup : '🚚 ' + T.en.homeDelivery + '\n📍 ' + o.address}\n\n`;
  o.lines.forEach((l,i) => s += `${i+1}. ${l.brand ? l.brand+' ' : ''}${l.name}${l.v !== '—' ? ' · ' + (isWholesale ? '' : 'Size ') + l.v : ''} × ${l.qty} = ${money(l.total)}\n`);
  s += `\nSubtotal: ${money(o.sub)}${o.fee ? `\nDelivery: ${money(o.fee)}` : ''}\n*Total: ${money(o.total)}*\nPayment: ${o.pay === 'upi' ? 'UPI' : o.type === 'pickup' ? 'Pay at store' : 'Cash on delivery'}${o.notes ? `\nNote: ${o.notes}` : ''}`;
  return s;
}
function place(){
  const g = id => ($(id)?.value || '').trim();
  co.name = g('#c_name'); co.phone = g('#c_phone'); if(co.type === 'home') co.address = g('#c_addr'); co.notes = g('#c_notes');
  let ok = true; const err = (id, bad) => { const e = $(id); if(e) e.textContent = bad ? t('required') : ''; if(bad) ok = false; };
  err('#e_name', !co.name); err('#e_phone', co.phone.replace(/\D/g,'').length < 10); if(co.type === 'home') err('#e_addr', !co.address);
  if(!ok) return;
  try{ localStorage.setItem('co-'+S.id, JSON.stringify(co)); }catch(e){}
  const lines = cartLines(), sub = cartSub(), fee = deliveryFee(sub, co.type);
  const o = { id:(S.orderPrefix||'OD') + Date.now().toString(36).slice(-6).toUpperCase(), date:new Date().toISOString(), ...co, sub, fee, total:sub+fee,
    lines:lines.map(l => ({ id:l.p.id, brand:l.p.brand||'', name:L(l.p.name), v:l.v.k, qty:l.qty, total:l.total })) };
  let orders = []; try{ orders = JSON.parse(localStorage.getItem(OK)) || []; }catch(e){}
  orders.unshift(o); try{ localStorage.setItem(OK, JSON.stringify(orders.slice(0,30))); }catch(e){}
  cart = []; saveCart();
  window.open(waLink(orderText(o)), '_blank');
  location.hash = '#/order/' + o.id;
}
function orderPage(id){
  let orders = []; try{ orders = JSON.parse(localStorage.getItem(OK)) || []; }catch(e){}
  const o = orders.find(x => x.id === id); if(!o) return `<div class="container empty">${t('noResults')}</div>`;
  const upi = o.pay === 'upi' && S.upi ? `upi://pay?pa=${encodeURIComponent(S.upi)}&pn=${encodeURIComponent(S.name)}&am=${o.total}&cu=INR&tn=${encodeURIComponent('Order '+o.id)}` : '';
  return `<div class="container" style="max-width:640px"><div class="success"><div class="tick">${icon('check',40)}</div><h1 style="font-size:40px">${t('orderPlaced')}</h1>
      <p class="muted">${t('orderId')}: <b style="color:var(--ink)">#${esc(o.id)}</b></p><p style="color:var(--ink2)">${t('sentWA')}</p></div>
    ${upi ? `<div class="panel" style="text-align:center;margin-bottom:16px"><a class="btn block" href="${upi}">${icon('percent',18)} ${t('payNow')} · ${money(o.total)}</a><p class="muted" style="margin:12px 0 0">${t('upiHint')}: <b style="color:var(--ink)">${esc(S.upi)}</b></p><p class="muted" style="margin:6px 0 0;font-size:13px">${t('payLater')}</p></div>` : ''}
    <div class="panel">${o.lines.map(l => `<div class="sum"><span>${esc(l.brand ? l.brand+' ' : '')}${esc(l.name)}${l.v!=='—'?' · '+esc(l.v):''} × ${l.qty}</span><b class="num">${money(l.total)}</b></div>`).join('')}
      ${o.fee ? `<div class="sum"><span class="muted">${t('delivery')}</span><span class="num">${money(o.fee)}</span></div>` : ''}<div class="sum total"><span>${t('total')}</span><b>${money(o.total)}</b></div></div>
    <div class="buy" style="margin-bottom:60px"><a class="btn wa" href="${waLink(orderText(o))}" target="_blank" rel="noopener">${icon('wa',18)} ${t('resendWA')}</a><a class="btn ghost" href="#/shop">${t('continueShopping')}</a></div></div>`;
}

/* ---------- router ---------- */
let lastRoute = '';
function route(){
  const h = location.hash || '#/';
  const [path, anchor] = h.slice(1).split('#');
  const parts = path.split('/').filter(Boolean);
  const key = parts.join('/');
  document.documentElement.lang = lang === 'hl' ? 'en' : lang;
  document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  let body = '', after = null, isHome = !parts.length;
  if(!parts.length) body = home();
  else if(parts[0] === 'shop'){ body = shop(parts[1]); after = () => renderGrid(parts[1]); }
  else if(parts[0] === 'p'){ if(lastRoute !== key) sel = { v:null, qty:1 }; body = product(parts[1]); }
  else if(parts[0] === 'checkout') body = checkout();
  else if(parts[0] === 'order') body = orderPage(parts[1]);
  else body = home();
  $('#app').innerHTML = header() + `<main>${body}</main>` + footer();
  document.body.classList.toggle('is-home', isHome);
  updateBadge(); after && after(); onScroll();
  const p = parts[0] === 'p' ? prod(parts[1]) : null;
  document.title = p ? `${p.brand ? p.brand+' ' : ''}${L(p.name)} | ${S.name}` : `${S.name} — ${L(S.tagline)}`;
  if(anchor){ setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior:'smooth' }), 60); }
  else if(lastRoute !== key) window.scrollTo(0,0);
  lastRoute = key;
  reveal();
}
function onScroll(){ const hd = $('#hdr'); if(!hd) return; const over = document.body.classList.contains('is-home') && scrollY < 60; hd.classList.toggle('over', over); hd.classList.toggle('solid', !over); }
let io;
function reveal(){
  if(!('IntersectionObserver' in window)){ document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')); return; }
  io = io || new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin:'0px 0px -40px 0px' });
  document.querySelectorAll('.reveal:not(.in)').forEach(e => io.observe(e));
}
addEventListener('hashchange', route);
addEventListener('scroll', onScroll, { passive:true });

/* ---------- public actions ---------- */
window.SF = {
  setLang(l){ lang = l; try{ localStorage.setItem('lang-'+S.id, l); }catch(e){} route(); cartDrawer(); },
  menu(open){ $('#mnav').classList.toggle('show', open); },
  openCart(){ cartDrawer(); $('#drawer').classList.add('show'); $('#scrim').classList.add('show'); },
  closeCart(){ $('#drawer').classList.remove('show'); $('#scrim').classList.remove('show'); },
  cq(i, d){ const l = cart[i]; if(!l) return; l.qty += d; if(l.qty <= 0) cart.splice(i,1); saveCart(); cartDrawer(); if(location.hash.startsWith('#/checkout')) route(); },
  filter(k, v){ shopState[k] = v; const parts = location.hash.slice(2).split('/'); if(k === 'q') renderGrid(parts[1]); else route(); if(k === 'q'){ const q = $('#q'); q && q.focus(); } },
  pick(v){ sel.v = v; const y = scrollY; route(); window.scrollTo(0, y); },
  q(d){ sel.qty = Math.max(1, sel.qty + d); $('#qn').textContent = sel.qty; },
  add(id, needSize){ if(needSize && !sel.v){ toast(t('chooseFirst')); return; } const p = prod(id); addToCart(id, sel.v || variants(p)[0].k, sel.qty); SF.openCart(); },
  waBuy(id, needSize){ if(needSize && !sel.v){ toast(t('chooseFirst')); return; } const p = prod(id), v = variants(p).find(x => x.k === (sel.v || variants(p)[0].k));
    window.open(waLink(`Hi ${S.name}, I want to order:\n${p.brand ? p.brand+' ' : ''}${L(p.name)}${v.k !== '—' ? ' · ' + (isWholesale ? '' : 'Size ') + v.k : ''} × ${sel.qty}\n${money(v.price*sel.qty)}\n${location.href}`), '_blank'); },
  co(k, v){ const g = id => ($(id)?.value ?? null); co.name = g('#c_name') ?? co.name; co.phone = g('#c_phone') ?? co.phone; co.address = g('#c_addr') ?? co.address; co.notes = g('#c_notes') ?? co.notes; co[k] = v; const y = scrollY; route(); window.scrollTo(0, y); },
  place
};

/* ---------- boot ---------- */
const r = document.documentElement.style;
for(const [k,v] of Object.entries(S.theme||{})) r.setProperty('--'+k, v);
document.body.insertAdjacentHTML('beforeend', `<div class="scrim" id="scrim" onclick="SF.closeCart()"></div><aside class="drawer" id="drawer" aria-label="Cart"></aside><div class="toast" id="toast"></div>`);
route();
})();

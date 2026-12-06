/* Al Labina — the catalogue page «اختر ما يدخل دارك» (choix.html).
   Products come from partners-catalog.js (ALB_CATALOG) and names / cities from partners-data.js (ALB_PARTNERS).
   This file adds what those two don't hold yet, word for word from the live /ar/choix pages (Dec 2026):
   the 10 categories in the live order, the states, and the one company with products that is missing there.
   Images stay on the live site (https://www.allabina.site/api/files/partner/<img>). */
window.ALB_CHOIX = {
  /* s = live slug (/ar/choix?categorie=<s>) · n = name on the item cards · ic = 3D icon in icons/ai/ */
  cats: [
    { s: 'peinture', n: 'الدهن', ic: 'paint' },
    { s: 'revetement-sol', n: 'الأرضيات', ic: 'floor' },
    { s: 'faience', n: 'الفايونس', ic: 'wall' },
    { s: 'portes', n: 'الأبواب', ic: 'door' },
    { s: 'fenetres', n: 'الشبابيك', ic: 'shop' },
    { s: 'eclairage', n: 'الإنارة', ic: 'bulb' },
    { s: 'cuisine', n: 'المطبخ', ic: 'faucet' },
    { s: 'sanitaire', n: 'الصحّي', ic: 'bathtub' },
    { s: 'mobilier', n: 'الأثاث', ic: 'sofa' },
    { s: 'jardin', n: 'الحديقة', ic: 'olive' },
  ],

  /* the live «الولاية» select */
  wilayas: ['تونس', 'أريانة', 'نابل', 'سوسة', 'صفاقس'],

  /* companies with products on /ar/choix that partners-data.js doesn't list yet (their page stays on the live site) */
  extra: {
    'frn-0003': {
      name: 'نجارة البلّوط (مثال)',
      city: 'صفاقس',
      logo: '68590396-935f-48b6-b84b-2f98ee619b49',
      items: [
        { a: 'art-00008', img: '722d634e-1459-47a2-81c1-f71348dc4d14', st: 15, u: 'للقطعة', n: 'باب بدرفتين ببلّار للتيراس', d: 'باب أبيض بدرفتين ومربّعات بلّار، يحلّ على التيراس.', c: 'الأبواب', p: '1 650,000', w: 'ألف وستّمائة وخمسون ديناراً' },
        { a: 'art-00007', img: '9242daa1-02e7-4906-8574-cbdedc49a086', st: 15, u: 'للقطعة', n: 'باب منزلق على سكّة', d: 'باب خشب منزلق على سكّة حديد سوداء، يربح البلاصة.', c: 'الأبواب', p: '890,000', w: 'ثمانمائة وتسعون ديناراً' },
        { a: 'art-00006', img: '45ebecfc-2cdf-4a27-b8a9-33ecb58e43d5', st: 15, u: 'للقطعة', n: 'باب بلّوط ببلّار مغشّى', d: 'باب داخلي من البلّوط يدخّل الضوء من شريط بلّار مغشّى.', c: 'الأبواب', p: '750,000', w: 'سبعمائة وخمسون ديناراً' },
        { a: 'art-00005', img: '302dd714-e1cd-43d8-a941-f70d010c5caf', st: 15, u: 'للقطعة', n: 'باب مصفّح للدخول', d: 'باب دخول مصفّح بلون رمادي غامق ومقبض إينوكس طويل.', c: 'الأبواب', p: '2 900,000', w: 'ألفان وتسعمائة دينار' },
      ],
    },
  },
};

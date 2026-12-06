/* Al Labina — partners shown on partenaires.html and suggested in the simulator's "التشطيبات" step.
   Copy is word for word from the live /ar/partenaires page (page 1: 24 of its 34 partners).
   Only FATISKA is a real partner; every "(مثال)" entry is a sample company made by Al Labina, as its text says.
   To add a partner: copy one object, give it a new id (its live page is /ar/partenaires/<id>) and a métier slug from ALB_METIERS. */
window.ALB_METIERS = [
  /* slug, name, group (architectes | fournisseurs | autres), 3D icon in icons/ai/ */
  { s: 'architecteinterieur', n: 'معماري داخلي', g: 'architectes', ic: 'palette' },
  { s: 'architecte', n: 'معماري', g: 'architectes', ic: 'blueprint' },
  { s: 'revetement', n: 'أرضيات وجليز', g: 'fournisseurs', ic: 'floor' },
  { s: 'materiaux', n: 'موادّ البناء', g: 'fournisseurs', ic: 'bricks' },
  { s: 'menuiserie', n: 'نجارة وأبواب', g: 'fournisseurs', ic: 'door' },
  { s: 'mobilier', n: 'أثاث', g: 'fournisseurs', ic: 'house' },
  { s: 'aluminium', n: 'ألومنيوم وبروفيلي', g: 'fournisseurs', ic: 'door' },
  { s: 'eclairage', n: 'إنارة', g: 'fournisseurs', ic: 'bulb' },
  { s: 'vitrerie', n: 'بلّار وزجاج', g: 'fournisseurs', ic: 'shop' },
  { s: 'jardin', n: 'حدائق', g: 'fournisseurs', ic: 'tree' },
  { s: 'peinture', n: 'دهن', g: 'fournisseurs', ic: 'paint' },
  { s: 'sanitaire', n: 'صحّي', g: 'fournisseurs', ic: 'faucet' },
  { s: 'cuisine', n: 'مطابخ', g: 'fournisseurs', ic: 'faucet' },
  { s: 'briques', n: 'آجر وبلوك', g: 'fournisseurs', ic: 'bricks' },
  { s: 'salledebain', n: 'أثاث بيت الحمّام', g: 'fournisseurs', ic: 'faucet' },
  { s: 'ciment', n: 'إسمنت، جير وجبس', g: 'fournisseurs', ic: 'bricks' },
  { s: 'incendie', n: 'السلامة من الحريق', g: 'fournisseurs', ic: 'shield' },
  { s: 'electromenager', n: 'إلكترومينجي', g: 'fournisseurs', ic: 'laptop' },
  { s: 'domotique', n: 'إنترفون ودار ذكية', g: 'fournisseurs', ic: 'laptop' },
  { s: 'parquet', n: 'باركي وفينيل', g: 'fournisseurs', ic: 'floor' },
  { s: 'solaire', n: 'بانوات سولار فوتوفولتاييك', g: 'fournisseurs', ic: 'bulb' },
  { s: 'fauxplafond', n: 'بلاكو وسقف معلّق', g: 'fournisseurs', ic: 'paint' },
  { s: 'banque', n: 'بنك', g: 'autres', ic: 'wallet' },
  { s: 'portails', n: 'بورتايات وموتورات', g: 'fournisseurs', ic: 'door' },
  { s: 'blindees', n: 'بيبان مصفّحة وأقفال', g: 'fournisseurs', ic: 'shield' },
  { s: 'beton', n: 'بيطون جاهز', g: 'fournisseurs', ic: 'crane' },
  { s: 'chauffage', n: 'تدفئة مركزية', g: 'fournisseurs', ic: 'faucet' },
  { s: 'assainissement', n: 'تطهير', g: 'fournisseurs', ic: 'faucet' },
  { s: 'ventilation', n: 'تهوئة', g: 'fournisseurs', ic: 'house' },
  { s: 'tuyauterie', n: 'تيوات وراكورات', g: 'fournisseurs', ic: 'faucet' },
  { s: 'fer', n: 'حديد البناء', g: 'fournisseurs', ic: 'toolbox' },
  { s: 'gardecorps', n: 'درابزين', g: 'fournisseurs', ic: 'wall' },
  { s: 'dressing', n: 'دريسينغ وخزائن', g: 'fournisseurs', ic: 'door' },
  { s: 'decoration', n: 'ديكور الحيوط', g: 'fournisseurs', ic: 'paint' },
  { s: 'marbre', n: 'رخام وحجر', g: 'fournisseurs', ic: 'floor' },
  { s: 'carriere', n: 'رمل وحصى', g: 'fournisseurs', ic: 'bricks' },
  { s: 'resine', n: 'ريزين', g: 'fournisseurs', ic: 'floor' },
  { s: 'volets', n: 'ستور وفولي', g: 'fournisseurs', ic: 'door' },
  { s: 'chauffeeau', n: 'سخّانات الماء', g: 'fournisseurs', ic: 'faucet' },
  { s: 'clotures', n: 'سياجات', g: 'fournisseurs', ic: 'wall' },
  { s: 'pvc', n: 'شبابيك PVC', g: 'fournisseurs', ic: 'door' },
  { s: 'isolation', n: 'عزل حراري وصوتي', g: 'fournisseurs', ic: 'wall' },
  { s: 'etancheite', n: 'عزل مائي', g: 'fournisseurs', ic: 'shield' },
  { s: 'couverture', n: 'قرميد وتغطية', g: 'fournisseurs', ic: 'house' },
  { s: 'securite', n: 'كاميرات وإنذار', g: 'fournisseurs', ic: 'shield' },
  { s: 'climatisation', n: 'كليماتيزور', g: 'fournisseurs', ic: 'house' },
  { s: 'piscine', n: 'مسابح', g: 'fournisseurs', ic: 'tree' },
  { s: 'prefabrique', n: 'مسبق الصنع', g: 'fournisseurs', ic: 'crane' },
  { s: 'ascenseur', n: 'مصاعد', g: 'fournisseurs', ic: 'crane' },
  { s: 'pompes', n: 'مضخّات وخزّانات', g: 'fournisseurs', ic: 'faucet' },
  { s: 'electricite', n: 'موادّ الكهرباء', g: 'fournisseurs', ic: 'bulb' },
  { s: 'adjuvants', n: 'موادّ كيميائية للبناء', g: 'fournisseurs', ic: 'toolbox' },
  { s: 'fournisseur', n: 'مزوّد', g: 'fournisseurs', ic: 'toolbox' },
  { s: 'autre', n: 'صنف آخر', g: 'autres', ic: 'handshake' },
];

window.ALB_PARTNERS = [
  /* id = live page /ar/partenaires/<id> · m = métier slug · d = text under the name · items/designs = catalogue size · city
     cover (optional) = file id of the photo the partner picked as its cover (/api/files/partner/<id>); without it, ALB_PIC picks one */
  { id: 'frn-0032', name: 'FATISKA design', m: 'architecteinterieur', d: 'اعمل بجد', city: 'صفاقس', real: true },
  { id: 'frn-0018', name: 'أثاث الدار (مثال)', m: 'mobilier', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'صفاقس' },
  { id: 'frn-0010', name: 'أرضيات الرخام (مثال)', m: 'revetement', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'صفاقس' },
  { id: 'frn-0012', name: 'أضواء الدار (مثال)', m: 'eclairage', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'تونس' },
  { id: 'frn-0008', name: 'ألوان الدار (مثال)', m: 'peinture', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'تونس' },
  { id: 'frn-0004', name: 'ألومنيوم الواجهة (مثال)', m: 'aluminium', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'سوسة' },
  { id: 'frn-0006', name: 'بلّار الصافي (مثال)', m: 'vitrerie', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 3, city: 'تونس' },
  { id: 'frn-0002', name: 'بيت الأبواب (مثال)', m: 'menuiserie', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'تونس' },
  { id: 'frn-0011', name: 'جليز الحيوط (مثال)', m: 'revetement', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'نابل' },
  { id: 'frn-0021', name: 'جنان الزيتون (مثال)', m: 'jardin', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'سوسة' },
  { id: 'frn-0020', name: 'حدائق الياسمين (مثال)', m: 'jardin', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'نابل' },
  { id: 'frn-0017', name: 'حمّامات العصر (مثال)', m: 'sanitaire', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'أريانة' },
  { id: 'frn-0028', name: 'دار الديكور (مثال)', m: 'architecteinterieur', d: 'مكتب مثال من صنع اللَّبنة، ليس مكتباً حقيقياً.', city: 'تونس' },
  { id: 'frn-0009', name: 'دهن الألوان الحيّة (مثال)', m: 'peinture', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'سوسة' },
  { id: 'frn-0007', name: 'زجاج المرايا (مثال)', m: 'vitrerie', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 3, city: 'صفاقس' },
  { id: 'frn-0005', name: 'شبابيك الضوء (مثال)', m: 'aluminium', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'أريانة' },
  { id: 'frn-0019', name: 'صالونات الراحة (مثال)', m: 'mobilier', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'تونس' },
  { id: 'frn-0016', name: 'صحّي الدار (مثال)', m: 'sanitaire', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'سوسة' },
  { id: 'frn-0029', name: 'فضاءات للتصميم الداخلي (مثال)', m: 'architecteinterieur', d: 'مكتب مثال من صنع اللَّبنة، ليس مكتباً حقيقياً.', city: 'صفاقس' },
  { id: 'frn-0013', name: 'فوانيس المدينة (مثال)', m: 'eclairage', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'سوسة' },
  { id: 'frn-0015', name: 'كوجينة الدار (مثال)', m: 'cuisine', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'تونس' },
  { id: 'frn-0023', name: 'مستودع البلوك (مثال)', m: 'materiaux', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', city: 'تونس' },
  { id: 'frn-0014', name: 'مطابخ العصر (مثال)', m: 'cuisine', d: 'شركة مثال من صنع اللَّبنة، ليست شركة حقيقية.', items: 4, city: 'صفاقس' },
  { id: 'frn-0025', name: 'مكتب الدار للعمارة (مثال)', m: 'architecte', d: 'مكتب مثال من صنع اللَّبنة، ليس مكتباً حقيقياً.', designs: 4, city: 'تونس' },
];

/* the 24 governorates, with the region the simulator prices them in and that region's price factor
   (1 = صفاقس الكبرى, the live simulator's reference; the other factors are placeholders to tune) */
window.ALB_WILAYAS = [
  ['تونس', 'تونس الكبرى', 1.06], ['أريانة', 'تونس الكبرى', 1.06], ['بن عروس', 'تونس الكبرى', 1.06], ['منوبة', 'تونس الكبرى', 1.06],
  ['نابل', 'الشمال الشرقي', 1.02], ['زغوان', 'الشمال الشرقي', 1.02], ['بنزرت', 'الشمال الشرقي', 1.02],
  ['باجة', 'الشمال الغربي', 0.94], ['جندوبة', 'الشمال الغربي', 0.94], ['الكاف', 'الشمال الغربي', 0.94], ['سليانة', 'الشمال الغربي', 0.94],
  ['سوسة', 'الساحل', 1.03], ['المنستير', 'الساحل', 1.03], ['المهدية', 'الساحل', 1.03],
  ['صفاقس', 'صفاقس الكبرى', 1],
  ['القيروان', 'الوسط الغربي', 0.93], ['القصرين', 'الوسط الغربي', 0.93], ['سيدي بوزيد', 'الوسط الغربي', 0.93],
  ['قابس', 'الجنوب الشرقي', 0.98], ['مدنين', 'الجنوب الشرقي', 0.98], ['تطاوين', 'الجنوب الشرقي', 0.98],
  ['قفصة', 'الجنوب الغربي', 0.96], ['توزر', 'الجنوب الغربي', 0.96], ['قبلي', 'الجنوب الغربي', 0.96],
];

/* A partner's pictures (they stay on the live site): its logo, and its cover = the photo it picked (cover above),
   else its first work photo, catalogue piece or design (ALB_CATALOG, partners-catalog.js). Called at run time. */
window.ALB_PIC = (() => {
  const LIVE = 'https://www.allabina.site/api/files';
  const cat = (id) => (window.ALB_CATALOG || {})[id] || {};
  const url = (kind, file, w) => `${LIVE}/${kind}/${file}?w=${w}`;
  /* every picture of a partner, cover first: [kind, file id, caption] */
  const all = (id) => {
    const p = (window.ALB_PARTNERS || []).find((x) => x.id === id) || {};
    const c = cat(id);
    const list = [
      ...(p.cover ? [['partner', p.cover, '']] : []),
      ...(c.photos || []).map((x) => ['partner', x.img, x.t || '']),
      ...(c.items || []).filter((x) => x.img).map((x) => ['partner', x.img, x.n]),
      ...(c.models || []).map((x) => ['model', x.img, x.n]),
    ];
    return list.filter((x, i) => list.findIndex((y) => y[1] === x[1]) === i);
  };
  return {
    url,
    all,
    logo: (id, w = 160) => (cat(id).logo ? url('partner', cat(id).logo, w) : ''),
    cover: (id) => all(id)[0] || null,
    /* what they do, in one line: the sample companies' text without its "sample" first sentence and its closing
       "this is how your company shows" line (the «مثال» tag says it); the real partner keeps its own line */
    line: (id) => {
      const p = (window.ALB_PARTNERS || []).find((x) => x.id === id) || {};
      if (p.real) return p.d || '';
      const t = String(cat(id).about || '').replace(/^(شركة|مكتب) مثال[^.]*\.\s*/, '').replace(/\s*هكّا [^.]*\.$/, '').trim();
      return t || p.d || '';
    },
  };
})();

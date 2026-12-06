/* =========================================================
   Al Labina — house models (modeles.html)
   The 25 models, their filters, the architects, the inside ideas and the quick-view popup.
   Pictures stay on the live site: https://www.allabina.site/api/files/<kind>/<id>?w=<width>
   Links: ?s=small|medium|large (size) · ?t=villa|dar|duplex|appart (type) · ?a=frn-0025 (architect) · ?m=<model> (opens it)
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LIVE = 'https://www.allabina.site/api/files';
  const src = (kind, id, w) => `${LIVE}/${kind}/${id}?w=${w}`;
  const set = (kind, id) => `${src(kind, id, 320)} 320w, ${src(kind, id, 640)} 640w, ${src(kind, id, 1280)} 1280w`;
  const ICON = (n) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="auto, 48px" alt="" width="256" height="256" loading="lazy" decoding="async">`;
  const GLYPH = (n, c = 'i') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  /* s = model · t = name · a = architect · p = partner id (has a page) · m2 · ty = type · fl = floors · bd = bedrooms · bt = bathrooms
     d = what's inside · img = [facade, 3D plan, 2D plan, inside] · c = [[structure from, to], [half-finished from, to]] in dinars (simulator) */
  const MODELS = [
    {"s": "villa-300-verre","t": "فيلا البلّار الكبيرة بالجاكوزي","a": "المعماري X","p": "","m2": 300,"ty": "villa","fl": 2,"bd": 5,"bt": 5,"d": "الصالون والماكلة لعشرة نفوس، والبلّار دايرين بيهم من ثلاث جيهات. كوجينتين (وحدة بجزيرتين ووحدة للخدمة)، دروج منحوت، قاراج لثلاث كراهب ومسبح طويل بجاكوزي. الفوق: خمس غرف كل وحدة ببيت بانوها، منهم سويت كبيرة بشرفة بلّار ودريسينغ، وصالة للعايلة.","img": ["d894cfdb-3438-4609-826d-2fd29728e9e3","25c34eed-3657-4e31-8efa-9c9ff8ee9b74","3adb9ccd-87f7-40ea-8886-5922473b9274","428d4694-4ae3-4561-b25d-31c4dbb666e4"],"c": [[165963,208373],[253707,318539]]},
    {"s": "villa-260-mediterraneenne","t": "فيلا متوسّطية بيضاء تشوف على البحر","a": "المعماري X","p": "","m2": 260,"ty": "villa","fl": 1,"bd": 4,"bt": 4,"d": "فيلا على الأرض، لياسة جير بيضاء وزوايا مدوّرة، وبرقولة خشب فوق تراس ترافرتين ومسبح يشوف على البحر. صالون كبير بحيوط بلّار تتزلّق، كوجينة وحدها بجزيرة، سويت رئيسية بدريسينغ وجنينة صغيرة متاعها، وثلاث غرف أخرى كل وحدة ببيت بانوها، وقاراج لكرهبتين.","img": ["7df2f7f7-f278-44ae-ab74-5d600f4ed0dc","276acef4-ae98-477f-9a23-9acaa979c00c","54bc2f10-51e9-4e1f-a704-6bd273f36269","fc5270d9-3ecd-44df-a79b-b6b636cef9fb"],"c": [[136862,171835],[215752,270885]]},
    {"s": "villa-250-porte-a-faux","t": "فيلا بطابق طاير فوق المسبح","a": "المعماري X","p": "","m2": 250,"ty": "villa","fl": 2,"bd": 5,"bt": 4,"d": "الطابق الفوقاني صندوق خشب أرز غامق خارج على تراس المسبح، واللوطاني الكلّ بلّار يتزلّق. صالون كبير، صالة للعايلة، كوجينة بجزيرة، زوز غرف لوطة وقاراج لكرهبتين. الفوق: سويت رئيسية بحوض، زوز غرف وسطح.","img": ["24df20bd-3a13-4a8b-ad59-40d9b492aaa0","db37f42f-3ad0-4265-b980-7ee59e28ce0f","9a10d2bd-6b3c-4ce6-ab9c-eac6934d51af","e5bd6930-4a7d-4612-9e10-fbdaba4c2e9d"],"c": [[138302,173644],[211423,265449]]},
    {"s": "villa-230-acier","t": "فيلا حديد أكحل وبلّار","a": "المعماري X","p": "","m2": 230,"ty": "villa","fl": 2,"bd": 4,"bt": 4,"d": "هيكل حديد أكحل وحيوط بلّار من غير إطارات، وصالون علوّو طابقين. أسانسور بلّار ودروج حديد، كوجينة بجزيرة طويلة، غرفة ضيوف لوطة، قاراج لكرهبتين ومسبح. الفوق: سويت رئيسية وزوز غرف، كل غرفة ببيت بانوها.","img": ["9335780e-9758-4adf-b4bf-0be133c129c0","39658519-ab85-475e-9317-743e8e33fe5f","ff92e019-d6aa-491f-942b-eef1b93d78aa","bd936b19-6e6f-434d-92ea-d69a3a0690e2"],"c": [[127238,159753],[194509,244213]]},
    {"s": "maison-200-californie","t": "دار دايرة بمسبح في وسطها","a": "المعماري X","p": "","m2": 200,"ty": "dar","fl": 1,"bd": 4,"bt": 3,"d": "دار على الأرض دايرة بفناء فيه مسبح طويل وقعدة بنار. سقف مسطّح بالخشب، وبلّار يتزلّق يحلّ الصالون الكبير والماكلة والكوجينة على المسبح. أربع غرف منهم سويت رئيسية، بيرو، ثلاث بيوت بانو وتواليت.","img": ["75d3e246-e7d1-48fe-ba19-ab53fbaadb54","3ccda4f8-0dee-44e4-a4bc-88c58e01722e","de601107-7797-447b-89af-d95fcf0af0af","cbe45290-1546-4f5b-bd89-57b0b47e2cd6"],"c": [[105278,132181],[165963,208373]]},
    {"s": "duplex-140-verre","t": "دوبلكس بزاوية بلّار","a": "المعماري X","p": "","m2": 140,"ty": "duplex","fl": 2,"bd": 4,"bt": 2,"d": "لياسة بيضاء وطابق فوقاني بمعدن رمادي غامق، وزاوية بلّار من غير عرصة في الطابقين. لوطة: صالون وكوجينة بجزيرة يحلّو على تراس، وتواليت للضيوف. الفوق: أربع غرف، زوز بيوت بانو وشرفة بلّار.","img": ["5560b637-ba7d-4791-b066-d14e621d0f85","0787c230-4726-4ac8-8056-7c775b4f0bd8","afbf1839-cc87-4e64-9714-e5e9bd520f09","86f695d1-f869-42bc-8794-90b035e7fe24"],"c": [[77449,97241],[118397,148652]]},
    {"s": "maison-130-scandinave","t": "دار خشب وبلّار بروح الشمال","a": "المعماري X","p": "","m2": 130,"ty": "dar","fl": 1,"bd": 4,"bt": 2,"d": "حجم واحد طويل بخشب غامق وخشب فاتح، وحيط بلّار كامل على تراس خشب. صالون وكوجينة بجزيرة وطاولة لستّة. سويت رئيسية ببيت بانوها ودريسينغ، ثلاث غرف أخرى، بيت بانو للعايلة وبيت غسيل.","img": ["a1a77224-8641-48dc-a234-985357b029c1","58db4462-f296-41f4-9ba5-c1aa871d7776","38ac26db-5b95-48a0-a30a-b2ca834eb7e5","4a8613b1-1121-4bb6-925a-382ebca3cdeb"],"c": [[68431,85918],[107876,135442]]},
    {"s": "maison-120-farmhouse","t": "دار ريفية عصرية بسقف عالي","a": "المعماري X","p": "","m2": 120,"ty": "dar","fl": 1,"bd": 3,"bt": 2,"d": "واجهة بيضاء بألواح واقفة وسقف حديد أكحل، والمثلّث متاع السقف الكلّ بلّار. صالة كبيرة بسقف عالي فيها الصالون والماكلة وكوجينة بجزيرة. سويت رئيسية بدريسينغ وبانيو، زوز غرف يقسمو بيت بانو، وبيت غسيل.","img": ["5cb09c4c-2cac-4912-b551-d1d6a2387b12","6c6270f9-bbbb-4c94-8838-c31f4981f0fc","7eff02af-02ec-48d5-a70e-facfa9b7a99d","c457caa5-041f-42d3-965c-59f2e4df2b86"],"c": [[63167,79309],[99578,125024]]},
    {"s": "maison-100-verre","t": "دار بيضاء بحيوط بلّار","a": "المعماري X","p": "","m2": 100,"ty": "dar","fl": 1,"bd": 3,"bt": 2,"d": "ستيل أوروبي بسيط: لياسة بيضاء، بلّار من القاعة للسقف وشبابك خشب. الصالون والطاولة والكوجينة بجزيرة في فضاء واحد يحلّ على تراس. سويت رئيسية ببيت بانوها، زوز غرف أخرى وبيت بانو بحوض.","img": ["9082f093-fd19-4b4b-a82a-5c64b4a0f572","c1f3013b-11c3-47d3-8d51-20640510e1db","b1156a94-c0d6-4fb8-8a96-9e0fc9ea9968","099be9dc-7d8b-48d7-ad17-daffc9a92f64"],"c": [[52639,66091],[82981,104186]]},
    {"s": "maison-90-eco","t": "دار ذكية تقتصد في الضوء","a": "المعماري X","p": "","m2": 90,"ty": "dar","fl": 1,"bd": 2,"bt": 1,"d": "مكعّب أبيض ورمادي، سطح أخضر، بلاكات شمسية وشارجور للكرهبة الكهربائية. الصالون والكوجينة بجزيرة يحلّو ببلّار يتزلّق على تراس بحيط أخضر. زوز غرف، بيت بانو، بيت غسيل وركن بيرو.","img": ["eb7f3444-12da-4daf-ad77-2ffe002eea79","8870376b-3bb5-4a1b-a583-da65f77a92cb","e937e0e1-aff9-4edc-8927-aae6e24e0b2d","aa926793-ca2b-4153-8c19-a9cc5c622829"],"c": [[47375,59481],[74683,93768]]},
    {"s": "villa-280-etage","t": "فيلا بطابق وقاراج","a": "المعماري X","p": "","m2": 280,"ty": "villa","fl": 2,"bd": 5,"bt": 4,"d": "لوطة: صالون واسع، ماكلة لثمانية، كوجينة بجزيرة، غرفة ضيوف ببيت بانوها وقاراج. الفوق: سويت رئيسية بدريسينغ، ثلاث غرف، قعدة للعايلة وتراس في السطح.","img": ["4e7d5fb5-766f-427e-b302-d9acfb6bf3fe","53a22155-a2a5-4a57-8102-5587de7d645b","fca66ee6-6c34-42c8-8d8e-1731b33bfbbb","1dc9ce04-0465-490d-85f8-ca30490415bc"],"c": [[154899,194481],[236793,297303]]},
    {"s": "villa-220","t": "فيلا على الأرض بمسبح","a": "المعماري X","p": "","m2": 220,"ty": "villa","fl": 1,"bd": 4,"bt": 4,"d": "الصالون والماكلة والكوجينة بجزيرة يحلّو على تراس ومسبح. جناح الليل فيه أربع غرف، منهم سويت رئيسية بدريسينغ وبيت بانو. قاراج وبيت غسيل. المسبح والجنينة موش داخلين في الحساب.","img": ["3465f5d4-7074-4ae4-9ca6-cbf2a27da00f","78aa855a-faf2-4f0b-99cb-09dbcbf4ae95","52a14162-e97e-4a8e-b6ed-e0518d3b599c","70d53eac-93ee-41ce-a79f-90f8e4e8f580"],"c": [[115806,145399],[182559,229210]]},
    {"s": "maison-180-etage","t": "دار بطابق: النهار لوطة والليل الفوق","a": "مكتب الدار للعمارة","p": "frn-0025","m2": 180,"ty": "dar","fl": 2,"bd": 4,"bt": 2,"d": "لوطة للنهار: صالون، ماكلة، كوجينة، تواليت للضيوف وتراس. الفوق لليل: أربع غرف، زوز بيوت بانو وزوز شرفات.","img": ["3e90e97a-19ea-45bd-84c4-b30e32807238","f5d5c4d8-9f8e-404b-907f-fe3423445371","ef854cf3-51e5-4db5-a2c0-3d5337f1b730","40833b3d-2423-447a-bf79-4da7b14ba7aa"],"c": [[99578,125024],[152224,191123]]},
    {"s": "maison-170","t": "دار عايلة واسعة","a": "مكتب الدار للعمارة","p": "frn-0025","m2": 170,"ty": "dar","fl": 1,"bd": 4,"bt": 3,"d": "أربع غرف، زوز منهم كل وحدة ببيت بانوها، بيت بانو للعايلة، كوجينة واسعة، صالون وماكلة، وتراس ببرقولة.","img": ["81afb6fc-e1ee-4d59-b285-8f9e64840a29","9effb771-0492-4ded-84b0-8d0df04d1068","15c8e07d-1990-4b19-9507-671c1a42c528","34280a7b-3574-419d-9904-2053ef5dbf64"],"c": [[89487,112354],[141068,177117]]},
    {"s": "maison-150-etage","t": "دار بطابق وتراس بأقواس","a": "المعماري X","p": "","m2": 150,"ty": "dar","fl": 2,"bd": 4,"bt": 2,"d": "لوطة: صالون واسع، طاولة لثمانية، كوجينة وحدها، زوز بيروات، تواليت للضيوف وتراس بأقواس. الفوق: أربع غرف وحدة منهم ببيت بانوها، بيت بانو للعايلة وتراس في السطح.","img": ["e5b84147-888d-498f-9e2e-4d23217f9e79","7677e07a-6fea-4716-bb9d-89f682424178","aeafeb08-9493-40cc-a1e9-b1b2a8fab65d","95f5fb39-0bb8-4bd2-81e2-6f8e8205d1c6"],"c": [[82981,104186],[126854,159270]]},
    {"s": "maison-150","t": "دار والصالون في قلبها","a": "مكتب الدار للعمارة","p": "frn-0025","m2": 150,"ty": "dar","fl": 1,"bd": 4,"bt": 2,"d": "أربع غرف في الأركان والصالون في الوسط، ماكلة، كوجينة فيها طاولة، زوز بيوت بانو وتراس مغطّى ببرقولة خشب.","img": ["1ce75380-6f3d-4d5b-ba0c-dc4867cba810","7c990ac4-31d0-4ce6-92f7-b9a5a305ed4d","0f936c2a-eb27-49fe-9b41-0baab03015e2","2c77bd2f-c4fb-42df-9a89-f42f40fb1974"],"c": [[78959,99136],[124472,156280]]},
    {"s": "maison-140-patio","t": "دار عربي بفسقية وشجرة قارص","a": "مكتب الدار للعمارة","p": "frn-0025","m2": 140,"ty": "dar","fl": 1,"bd": 3,"bt": 2,"d": "على الطريقة التونسية: وسط دار محلول فيه فسقية وشجرة قارص، ودايرين بيه ثلاث غرف، صالون، ماكلة، كوجينة وزوز بيوت بانو.","img": ["b4144279-ed69-4a68-b9fe-4bc9427e317b","b9e48ee4-708f-4ad7-a005-47a27f7d5d2e","05f9a97c-905e-42d4-81ec-2497c0988053","3438ec67-b626-4f35-a350-993858dcb394"],"c": [[73695,92527],[116174,145861]]},
    {"s": "duplex-125","t": "دوبلكس عايلي بأربع غرف","a": "المعماري X","p": "","m2": 125,"ty": "duplex","fl": 2,"bd": 4,"bt": 1,"d": "لوطة للنهار: صالون، طاولة لستّة، كوجينة محلولة بجزيرة، تواليت للضيوف وتراس من التالي. الفوق لليل: أربع غرف، بيت بانو بحوض وشرفة.","img": ["3a4a92db-1784-4804-a40c-c8bab98806fb","530e2914-a58f-4330-8486-fc82ddb45ac5","16095ee6-47f2-4fd0-92aa-9c5b142282a2","1d0a6316-7938-453d-a128-95816afc7c8b"],"c": [[69151,86822],[105711,132725]]},
    {"s": "maison-120","t": "أربع غرف، وكل متر محسوب","a": "مكتب العمران للعمارة","p": "frn-0026","m2": 120,"ty": "dar","fl": 1,"bd": 4,"bt": 1,"d": "أربع غرف ملمومين في جناح واحد، صالون بفوتاي ركن، طاولة لستّة، كوجينة وحدها، بيت بانو وتواليت وحدو، وتراس مغطّى على الواجهة.","img": ["09ad81dd-79af-4a72-a0e8-8964359b45ba","c7b863a7-e524-441f-a1b6-5a48e45f05ff","4263c140-f3fe-4dc4-9158-f79aca90488c","a18688f9-e81f-48f0-bf8a-a77b54a4db8a"],"c": [[63167,79309],[99578,125024]]},
    {"s": "maison-110-moderne","t": "دار عصرية تحلّ على البرقولة","a": "مكتب العمران للعمارة","p": "frn-0026","m2": 110,"ty": "dar","fl": 1,"bd": 3,"bt": 3,"d": "فضاء واحد محلول فيه الصالون وطاولة لستّة وكوجينة بجزيرة، يحلّ بأبواب بلّار عراض على تراس ببرقولة. سويت رئيسية ببيت بانوها، زوز غرف أخرى، زوز بيوت بانو وبيت غسيل.","img": ["9d5c96b1-31e2-423b-8168-8507956e2c20","f13d7215-da41-4e57-9de7-802cc31e9c87","bb846f46-571e-4d9c-b920-4e3d6bb34c1b","40db659b-24d1-4574-806e-9337120662d2"],"c": [[57903,72700],[91280,114605]]},
    {"s": "maison-110","t": "دار ثلاث غرف وتراس بأقواس","a": "مكتب القوس للعمارة","p": "frn-0027","m2": 110,"ty": "dar","fl": 1,"bd": 3,"bt": 1,"d": "ثلاث غرف في صفّ واحد، صالون واسع وطاولة لستّة، كوجينة وحدها، بيت بانو وتواليت وحدو، وتراس بأقواس على الواجهة.","img": ["3919587d-d518-4deb-8622-05df9f1e7052","e7471e2e-81d3-46c1-9225-b486849f2cac","bbbc7b70-d0c2-4acb-8e9e-e66a30d47312","2450103a-4239-4db2-881b-c74aac4fe526"],"c": [[57903,72700],[91280,114605]]},
    {"s": "appartement-95","t": "شقّة بزوز غرف وشرفة","a": "مكتب العمران للعمارة","p": "frn-0026","m2": 95,"ty": "appart","fl": 1,"bd": 2,"bt": 1,"d": "الصالون وركن الماكلة يحلّو على الشرفة، كوجينة وحدها فيها ركن غسيل، زوز غرف، بيت بانو وتواليت وحدو.","img": ["","959e0bd4-bfe4-498a-a8b0-a2827fb6432a","0346ac56-7344-4352-ae15-7ecda1cb7c1f","f87afaa7-a136-48f0-be3a-afc8ee8add12"],"c": [[50007,62786],[78832,98977]]},
    {"s": "maison-90","t": "دار صغيّرة بزوز غرف","a": "مكتب القوس للعمارة","p": "frn-0027","m2": 90,"ty": "dar","fl": 1,"bd": 2,"bt": 1,"d": "زوز غرف جنب بعضهم، صالون بركن ماكلة، كوجينة وحدها، بيت بانو، وتراس مغطّى واسع.","img": ["1510ef1d-f32e-4f8c-b3da-ec44188f4908","c110e342-8921-4168-a723-a8f287ce8140","46c5f547-c37c-4e65-8842-fb823c354eb9","1c49c08e-bf54-49a3-aa81-6ee1c2f30db9"],"c": [[47375,59481],[74683,93768]]},
    {"s": "maison-80","t": "دار بجنينة صغيرة من التالي","a": "مكتب القوس للعمارة","p": "frn-0027","m2": 80,"ty": "dar","fl": 1,"bd": 2,"bt": 1,"d": "زوز غرف، صالون بطاولة لأربعة، كوجينة وحدها، بيت بانو، مدخل مغطّى، وجنينة من التالي فيها شجرة قارص وقعدة.","img": ["40c2ec5f-3e95-4d74-9768-70d4817ac983","539b3045-962a-459f-95ce-c958c6d2d857","7c3201bf-5c10-4802-a692-8be7574f86fa","a6a658a1-d82e-487c-8953-94e25ead2bd6"],"c": [[42111,52872],[66385,83349]]},
    {"s": "maison-70","t": "أوّل دار: صغيرة وتكفي","a": "مكتب القوس للعمارة","p": "frn-0027","m2": 70,"ty": "dar","fl": 1,"bd": 1,"bt": 1,"d": "بداية على قدّها: غرفة، صالون، كوجينة محلولة فيها طاولة، بيت بانو وتراس مغطّى على الواجهة.","img": ["783969bf-907f-4360-9eb3-29b4d9d60db0","b99139b5-6154-4ccd-a224-89e726491532","5b32c703-55b4-493e-8061-613518b0857f","a307cdf1-ebf4-4305-b13b-f55c8eeb1123"],"c": [[36847,46263],[58087,72930]]}
  ];
  const ARCHS = [
    { id: 'frn-0025', n: 'مكتب الدار للعمارة', does: 'فيلات · ديار فردية · ترميم وتوسعة', cover: 'fbfc710b-f323-4d90-a6a7-a730ce6afb02', logo: 'd0c673d4-93d0-4a59-9a76-8679b99ceedb', href: 'architecte.html?id=frn-0025#works' },
    { id: 'frn-0026', n: 'مكتب العمران للعمارة', does: 'عمارات · مصحّات وعيادات · محلّات ومكاتب', cover: '269e51d5-758b-4813-add3-01bb312f9a20', logo: '89f416a7-4aba-4487-a9f2-c95ba0568b19', href: 'architecte.html?id=frn-0026#works' },
    { id: 'frn-0027', n: 'مكتب القوس للعمارة', does: 'ديار فردية · نزل وسياحة · ترميم وتوسعة', cover: '60c29dcb-a4b1-47c6-8334-cba7d6a38518', logo: 'c24ae47a-1c5f-49e5-9507-d8e32cfe911f', href: 'architecte.html?id=frn-0027#works' },
  ];
  const TYPES = { villa: 'فيلا', dar: 'دار', duplex: 'دوبلكس', appart: 'شقّة' };
  const SIZES = [
    { k: '', t: 'الكلّ', ok: () => true },
    { k: 'small', t: 'أقلّ من 100 م²', ok: (m) => m.m2 < 100 },
    { k: 'medium', t: 'من 100 لـ160 م²', ok: (m) => m.m2 >= 100 && m.m2 <= 160 },
    { k: 'large', t: 'أكثر من 160 م²', ok: (m) => m.m2 > 160 },
  ];
  const VIEWS = ['الواجهة', 'البلان 3D', 'البلان 2D', 'من الداخل'];
  const rooms = (n) => (n === 1 ? 'غرفة' : n === 2 ? 'زوز غرف' : `${n} غرف`);
  const baths = (n) => (n === 1 ? 'بيت بانو' : n === 2 ? 'زوز بيوت بانو' : `${n} بيوت بانو`);
  const levels = (m) => (m.ty === 'appart' ? 'مستوى واحد' : m.fl === 1 ? 'أرضي' : 'بطابق');
  const k = (v) => Math.round(v / 1000).toLocaleString('fr-FR').replace(/ | /g, ' ');
  const cover = (m) => m.img[0] || m.img[3] || m.img[1];
  const mark = (name) => (name.match(/X$/) ? 'X' : name.replace(/^مكتب\s+/, '').replace(/^ال/, '').trim().charAt(0));

  /* ---------- state from the address ---------- */
  const url = new URL(location.href);
  const S = {
    size: SIZES.some((x) => x.k === url.searchParams.get('s')) ? url.searchParams.get('s') : '',
    type: TYPES[url.searchParams.get('t')] ? url.searchParams.get('t') : '',
    arch: ARCHS.some((x) => x.id === url.searchParams.get('a')) ? url.searchParams.get('a') : '',
    sort: 'new',
  };
  const writeUrl = (model) => {
    const u = new URL(location.href);
    [['s', S.size], ['t', S.type], ['a', S.arch], ['m', model || '']].forEach(([n, v]) => (v ? u.searchParams.set(n, v) : u.searchParams.delete(n)));
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  };
  const base = () => MODELS.filter((m) => (!S.type || m.ty === S.type) && (!S.arch || m.p === S.arch));
  const list = () => {
    const r = base().filter(SIZES.find((x) => x.k === S.size).ok);
    if (S.sort === 'small') r.sort((a, b) => a.m2 - b.m2);
    if (S.sort === 'big') r.sort((a, b) => b.m2 - a.m2);
    return r;
  };

  /* ---------- hero numbers (from the data) ---------- */
  const m2s = MODELS.map((m) => m.m2);
  $$('[data-n-total]').forEach((e) => { e.textContent = MODELS.length; });
  $$('[data-min]').forEach((e) => { e.textContent = Math.min(...m2s); });
  $$('[data-max]').forEach((e) => { e.textContent = Math.max(...m2s); });
  $$('[data-n-types]').forEach((e) => { e.textContent = new Set(MODELS.map((m) => m.ty)).size; });

  /* ---------- the toolbar ---------- */
  const chips = $('[data-sizes]');
  const typeSel = $('[data-type]');
  const sortSel = $('[data-sort]');
  const on = $('[data-on]');
  if (typeSel) {
    typeSel.insertAdjacentHTML('beforeend', Object.entries(TYPES).map(([v, t]) => `<option value="${v}">${t} (${MODELS.filter((m) => m.ty === v).length})</option>`).join(''));
    typeSel.value = S.type;
    typeSel.addEventListener('change', () => { S.type = typeSel.value; paint(true); });
  }
  sortSel?.addEventListener('change', () => { S.sort = sortSel.value; paint(true); });
  function paintChips() {
    const b = base();
    chips.innerHTML = SIZES.map((x) => {
      const n = b.filter(x.ok).length;
      return `<button class="md-chip" type="button" data-size="${x.k}" aria-pressed="${S.size === x.k}"${n || !x.k ? '' : ' disabled'}>${x.t}<small>${n}</small></button>`;
    }).join('');
  }
  chips?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-size]');
    if (!b || b.disabled) return;
    S.size = b.dataset.size;
    paint(true);
  });
  on?.addEventListener('click', (e) => {
    if (!e.target.closest('button')) return;
    S.arch = '';
    paint(true);
  });

  /* ---------- the grid ---------- */
  const grid = $('[data-grid]');
  const empty = $('[data-empty]');
  const count = $('[data-count]');
  const card = (m, i) => {
    const by = m.a;
    const views = m.img.filter(Boolean).length;
    return `<li class="md-card is-new" style="--k:${Math.min(i, 12)}">
      <a class="md-open" href="modeles.html?m=${m.s}" data-m="${m.s}">
        <span class="md-ph">
          <img class="md-ph-a" src="${src('model', cover(m), 640)}" srcset="${src('model', cover(m), 320)} 320w, ${src('model', cover(m), 640)} 640w" sizes="(max-width: 640px) 46vw, (max-width: 1100px) 31vw, 290px" alt="${esc(m.t)}" width="640" height="480" loading="${i < 8 ? 'eager' : 'lazy'}" decoding="async">
          ${m.img[1] ? `<img class="md-ph-b" src="${src('model', m.img[1], 640)}" alt="" width="640" height="480" loading="lazy" decoding="async">` : ''}
          <span class="md-m2"><bdi>${m.m2}</bdi><small>م²</small></span>
          <span class="md-views" aria-hidden="true">${'<i></i>'.repeat(views)}</span>
        </span>
        <span class="md-body">
          <span class="md-by"><span class="md-av" aria-hidden="true">${esc(mark(by))}</span><span>${esc(by)}</span><em class="md-tag">مثال</em></span>
          <b>${esc(m.t)}</b>
          <span class="md-specs"><span>${TYPES[m.ty]}</span><span>${rooms(m.bd)}</span><span>${levels(m)}</span></span>
        </span>
      </a>
    </li>`;
  };
  let shown = [];
  function paint(changed) {
    shown = list();
    paintChips();
    const draw = () => {
      grid.innerHTML = shown.map(card).join('');
      empty.hidden = shown.length > 0;
      count.textContent = shown.length;
      if (typeSel && typeSel.value !== S.type) typeSel.value = S.type;
      const a = ARCHS.find((x) => x.id === S.arch);
      on.hidden = !a;
      if (a) $('b', on).textContent = a.n;
    };
    draw();
    if (changed) writeUrl('');
  }
  $('[data-reset]')?.addEventListener('click', () => {
    Object.assign(S, { size: '', type: '', arch: '' });
    paint(true);
  });
  grid.addEventListener('click', (e) => {
    const a = e.target.closest('[data-m]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open(a.dataset.m, 0, a);
  });
  paint(false);

  /* ---------- the architects ---------- */
  const archs = $('[data-archs]');
  if (archs) {
    archs.innerHTML = ARCHS.map((a) => {
      const n = MODELS.filter((m) => m.p === a.id).length;
      return `<li class="md-ar">
        <span class="md-ar-ph">
          <img src="${src('partner', a.cover, 640)}" srcset="${src('partner', a.cover, 320)} 320w, ${src('partner', a.cover, 640)} 640w" sizes="(max-width: 900px) 78vw, 390px" alt="من خدمة ${esc(a.n)}" width="640" height="400" loading="lazy" decoding="async">
          <span class="md-ar-lg"><img src="${src('partner', a.logo, 160)}" alt="" width="160" height="160" loading="lazy" decoding="async"></span>
        </span>
        <span class="md-ar-body">
          <span class="md-ar-name">${esc(a.n)}<em class="md-tag">مثال</em></span>
          <span class="md-ar-does">${esc(a.does)}</span>
          <span class="md-ar-acts">
            <a href="${a.href}">شوف خدمتو ${GLYPH('arrow')}</a>
            ${n ? `<button type="button" data-arch="${a.id}">نماذجو هنا (${n})</button>` : ''}
          </span>
        </span>
      </li>`;
    }).join('');
    archs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-arch]');
      if (!b) return;
      Object.assign(S, { arch: b.dataset.arch, size: '', type: '' });
      paint(true);
      $('#md-list').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* ---------- ideas from the inside ---------- */
  const strip = $('[data-strip]');
  if (strip) {
    strip.innerHTML = MODELS.filter((m) => m.img[3]).map((m) => `<li class="md-in">
      <button type="button" data-inside="${m.s}" aria-label="${esc(m.t)}: من الداخل">
        <img src="${src('model', m.img[3], 640)}" srcset="${src('model', m.img[3], 320)} 320w, ${src('model', m.img[3], 640)} 640w" sizes="(max-width: 640px) 46vw, 300px" alt="" width="640" height="800" loading="lazy" decoding="async">
        <span><b>${esc(m.t)}</b><bdi>${m.m2} م²</bdi></span>
      </button>
    </li>`).join('');
    strip.addEventListener('click', (e) => {
      const b = e.target.closest('[data-inside]');
      if (b) open(b.dataset.inside, 3, b);
    });
    $$('[data-strip-go]').forEach((b) => b.addEventListener('click', () => {
      const step = Math.max(260, strip.clientWidth * 0.8) * Number(b.dataset.stripGo);
      strip.scrollBy({ left: step, behavior: reduce ? 'auto' : 'smooth' });
    }));
  }

  /* =========================================================
     The popup
     ========================================================= */
  const pop = $('[data-pop]');
  const panel = $('.md-pop-panel', pop);
  const track = $('[data-track]', pop);
  const tabs = $('[data-tabs]', pop);
  const info = $('[data-info]', pop);
  let cur = null; // the model shown
  let from = null; // what to focus back
  let slides = [];
  let at = 0;

  function fill(m, view) {
    cur = m;
    slides = m.img.map((id, i) => ({ id, i })).filter((x) => x.id);
    track.innerHTML = slides.map((x, n) => `<li class="${x.i === 1 || x.i === 2 ? 'is-plan' : ''}" role="group" aria-roledescription="تصويرة" aria-label="${VIEWS[x.i]} (${n + 1} من ${slides.length})">
      <img src="${src('model', x.id, 1280)}" srcset="${set('model', x.id)}" sizes="(max-width: 900px) 100vw, 680px" alt="${esc(m.t)} — ${VIEWS[x.i]}" width="1280" height="960" decoding="async"${n ? ' loading="lazy"' : ''}>
    </li>`).join('');
    tabs.innerHTML = slides.map((x, n) => `<button class="md-pop-tab" type="button" role="tab" aria-selected="false" data-go="${n}">
      <img src="${src('model', x.id, 320)}" alt="" width="320" height="240" loading="lazy" decoding="async">${VIEWS[x.i]}</button>`).join('');
    const sf = m.c[1][1];
    const bar = (r) => `style="--a:${((r[0] / sf) * 100).toFixed(1)}%;--w:${(((r[1] - r[0]) / sf) * 100).toFixed(1)}%"`;
    const i = shown.indexOf(m);
    const arch = ARCHS.find((a) => a.id === m.p);
    info.innerHTML = `
      <p class="md-pi-by"><span class="md-av" aria-hidden="true">${esc(mark(m.a))}</span><span>تصميم <b>${esc(m.a)}</b></span><em class="md-tag">مثال</em></p>
      <h2 id="md-pop-title">${esc(m.t)}</h2>
      <ul class="md-pi-specs">
        <li>${ICON('blueprint')}<b><bdi>${m.m2}</bdi> م²</b><small>مغطّاة</small></li>
        <li>${ICON('house')}<b>${TYPES[m.ty]}</b><small>النوع</small></li>
        <li>${ICON('extension')}<b>${levels(m)}</b><small>${m.fl === 1 ? 'من غير دروج' : 'لوطة والفوق'}</small></li>
        <li>${ICON('door')}<b>${m.bd}</b><small>${m.bd === 1 ? 'غرفة نوم' : 'غرف نوم'}</small></li>
        <li>${ICON('bathtub')}<b>${m.bt}</b><small>${m.bt === 1 ? 'بيت بانو' : 'بيوت بانو'}</small></li>
      </ul>
      <p class="md-pi-desc">${esc(m.d)}</p>
      <div class="md-pi-cost">
        <p class="md-pi-k">${ICON('calculator')}قدّاش تتكلّف تقريبا؟</p>
        <div class="md-pi-row"><div><span>الهيكل (الأشغال الكبرى)</span><b>من <bdi>${k(m.c[0][0])}</bdi> لـ<bdi>${k(m.c[0][1])}</bdi> <small>ألف د.ت</small></b></div><span class="md-pi-bar" aria-hidden="true"><i ${bar(m.c[0])}></i></span></div>
        <div class="md-pi-row"><div><span>نصف جاهز (من غير تشطيب)</span><b>من <bdi>${k(m.c[1][0])}</bdi> لـ<bdi>${k(m.c[1][1])}</bdi> <small>ألف د.ت</small></b></div><span class="md-pi-bar" aria-hidden="true"><i ${bar(m.c[1])}></i></span></div>
        <p class="md-pi-fine">حساب تقريبي من حاسبة اللّبنة: موادّ ويد عاملة، من غير الأداءات ومن غير التشطيب. يتبدّل حسب الجهة، وموش ديفي.</p>
      </div>
      <div class="md-pi-acts">
        <a class="md-btn md-btn--y" href="simulateur.html?kind=construction">احسب كلفتها بالتفصيل</a>
        <a class="md-btn md-btn--ink" href="commencer.html">ابدأ مشروعك بيها</a>
        ${arch ? `<a class="md-pi-arch" href="${arch.href}">شوف خدمة ${esc(arch.n)} ${GLYPH('arrow')}</a>` : ''}
      </div>
      <div class="md-pi-more">
        <button type="button" data-step="-1"${i <= 0 ? ' disabled' : ''}>${GLYPH('arrow')}اللي قبلو</button>
        <span>${i >= 0 ? `<bdi>${i + 1} / ${shown.length}</bdi>` : ''}</span>
        <button type="button" data-step="1"${i < 0 || i >= shown.length - 1 ? ' disabled' : ''}>اللي بعدو${GLYPH('arrow')}</button>
      </div>`;
    info.scrollTop = 0;
    $('.md-pop-body', pop).scrollTop = 0;
    let want = slides.findIndex((x) => x.i === view);
    if (want < 0) want = Math.max(0, slides.findIndex((x) => x.i === 3)); // no facade: start inside, like the card
    go(want, false);
    writeUrl(m.s);
  }

  /* which picture is showing */
  const dir = () => (getComputedStyle(track).direction === 'rtl' ? -1 : 1);
  function mark2(n) {
    at = n;
    const all = $$('.md-pop-tab', tabs);
    all.forEach((t, j) => t.setAttribute('aria-selected', String(j === n)));
    $('[data-img="-1"]', pop).disabled = n <= 0;
    $('[data-img="1"]', pop).disabled = n >= slides.length - 1;
    const t = all[n];
    if (t) { // keep the chosen thumbnail in sight (only the tab row moves)
      const a = t.getBoundingClientRect(); const b = tabs.getBoundingClientRect();
      if (a.left < b.left) tabs.scrollBy({ left: a.left - b.left - 12, behavior: reduce ? 'auto' : 'smooth' });
      else if (a.right > b.right) tabs.scrollBy({ left: a.right - b.right + 12, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  function go(n, smooth = true) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    track.scrollTo({ left: dir() * n * track.clientWidth, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    mark2(n);
  }
  let scrollT = 0;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollT);
    scrollT = setTimeout(() => {
      const n = Math.round(Math.abs(track.scrollLeft) / Math.max(1, track.clientWidth));
      if (n !== at && n < slides.length) mark2(n);
    }, 80);
  }, { passive: true });
  tabs.addEventListener('click', (e) => { const t = e.target.closest('[data-go]'); if (t) go(Number(t.dataset.go)); });
  pop.addEventListener('click', (e) => {
    const b = e.target.closest('[data-img]');
    if (b) { go(at + Number(b.dataset.img)); return; }
    const s = e.target.closest('[data-step]');
    if (s && !s.disabled) { const i = shown.indexOf(cur) + Number(s.dataset.step); if (shown[i]) fill(shown[i], 0); return; }
    if (e.target.closest('[data-close]')) close();
  });

  function open(slug, view = 0, opener = null) {
    const m = MODELS.find((x) => x.s === slug);
    if (!m) return;
    from = opener || document.activeElement;
    pop.hidden = false;
    document.documentElement.classList.add('md-lock');
    fill(m, view);
    requestAnimationFrame(() => requestAnimationFrame(() => pop.classList.add('is-open')));
    panel.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  }
  function close() {
    if (pop.hidden) return;
    pop.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    writeUrl('');
    setTimeout(() => {
      pop.hidden = true;
      panel.style.translate = '';
      document.documentElement.classList.remove('md-lock');
      const back = from && document.contains(from) ? from : $(`[data-m="${cur?.s}"]`, grid);
      back?.focus({ preventScroll: true });
    }, reduce ? 0 : 380);
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest('input, select, textarea')) {
      e.preventDefault();
      go(at + (e.key === 'ArrowLeft' ? 1 : -1)); // RTL: left is the next one
      return;
    }
    if (e.key === 'Tab') { // keep the focus inside
      const f = $$('a[href], button:not(:disabled), [tabindex="0"]', panel).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  /* phones: drag the sheet down by its handle to close it */
  const grip = $('.md-pop-grip', pop);
  let y0 = null; let dy = 0;
  grip.addEventListener('pointerdown', (e) => { y0 = e.clientY; dy = 0; try { grip.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ } pop.classList.add('is-drag'); });
  grip.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); panel.style.translate = `0 ${dy}px`; });
  const drop = () => {
    if (y0 === null) return;
    y0 = null; pop.classList.remove('is-drag');
    panel.style.translate = '';
    if (dy > 110) close();
  };
  grip.addEventListener('pointerup', drop);
  grip.addEventListener('pointercancel', drop);

  /* the fanned pictures in the hero open their model */
  $('[data-hero-m]')?.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    open(e.currentTarget.dataset.heroM, 0, e.currentTarget);
  });

  /* a model asked for in the address opens straight away */
  const want = url.searchParams.get('m');
  if (want && MODELS.some((m) => m.s === want)) open(want, 0, null);
})();

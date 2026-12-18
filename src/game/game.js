import AsyncStorage from '@react-native-async-storage/async-storage';
const mem={};
export const store={get:k=>(k in mem?mem[k]:null),set(k,v){mem[k]=v;try{AsyncStorage.setItem(k,v)}catch(e){}}};
export async function loadStore(){for(const k of['ferma3d_v1','ferma3d_v1_lang','ferma3d_v1_intro']){try{const v=await AsyncStorage.getItem(k);if(v!=null)mem[k]=v}catch(e){}}}
export const host={beep:null,copy:null,share:null,paste:null};
const listeners=new Set();
export const subscribe=f=>{listeners.add(f);return()=>listeners.delete(f)};
const emit=()=>{for(const f of listeners)f()};
export const ui={toast:'',toastId:0,modal:null,sheet:null,sms:[],smsMore:0,hud:{clock:'',lvl:'',xp:0,coins:'',cap:'',rep:''},splash:null,film:null,err:'',help:null,imp:'',walk:false,muted:false};
/* ================= ДАННЫЕ ИГРЫ ================= */
const ITEMS={
 wheat:{n:'Пшеница',i:'🌾',p:4}, corn:{n:'Кукуруза',i:'🌽',p:9}, carrot:{n:'Морковь',i:'🥕',p:16},
 berry:{n:'Клубника',i:'🍓',p:26},
 milk:{n:'Молоко',i:'🥛',p:24}, egg:{n:'Яйцо',i:'🥚',p:15}, wool:{n:'Шерсть',i:'🧶',p:45},
 cookie:{n:'Печенье',i:'🍪',p:90}, cheese:{n:'Сыр',i:'🧀',p:110}, popcorn:{n:'Попкорн',i:'🍿',p:50}
};
const CROPS={wheat:{cost:3,t:15,lv:1,qty:2,rot:20},corn:{cost:8,t:30,lv:2,qty:2,rot:20},carrot:{cost:15,t:45,lv:3,qty:2,rot:20},berry:{cost:26,t:60,lv:4,qty:2,rot:20}};
const ANIMALS={
 chicken:{n:'Курятник',one:'Курица',i:'🐔',out:'egg',feed:{wheat:1},t:20,price:220,pen:0,lv:1,max:6},
 cow:{n:'Коровы',one:'Корова',i:'🐄',out:'milk',feed:{wheat:2},t:30,price:550,pen:0,lv:1,max:5},
 sheep:{n:'Овцы',one:'Овца',i:'🐑',out:'wool',feed:{corn:2},t:50,price:1100,pen:1500,lv:4,max:5}
};
const FACT={
 bakery:{n:'Печеньковая',i:'🍪',out:'cookie',need:{milk:1,wheat:2,egg:1},t:35,price:900,lv:2},
 cheese:{n:'Сыроварня',i:'🧀',out:'cheese',need:{milk:3},t:50,price:2000,lv:3},
 popcorn:{n:'Попкорн-цех',i:'🍿',out:'popcorn',need:{corn:3},t:30,price:3200,lv:5}
};
const KEY='ferma3d_v1';
const DAY=150e3,NIGHT=150e3,CYCLE=DAY+NIGHT; // длина дня и ночи в мс
const now=()=>Date.now();
const fresh=()=>({coins:500,xp:0,lv:1,cap:80,inv:{wheat:10},
 plots:Array.from({length:16},(_,i)=>({open:i<6,c:null,end:0})),
 an:{chicken:{own:true,list:[{end:0,busy:false},{end:0,busy:false}]},
     cow:{own:true,list:[{end:0,busy:false}]},sheep:{own:false,list:[]}},
 fa:{bakery:{own:false,end:0,busy:false},cheese:{own:false,end:0,busy:false},popcorn:{own:false,end:0,busy:false}},
 orders:[],cyc:CYCLE,evt:300000,sms:[],warn:0,dead:'',t0:now(),seen:now(),bill:0,loan:null,rep:{}});
const easy=()=>S.lv<=3,price=k=>Math.round(ITEMS[k].p*(easy()?1.5:1));
let S=fresh();
function loadState(raw){try{const s=JSON.parse(raw);if(s&&s.plots){S=Object.assign(fresh(),s);if(!('rep' in s))S.rep=null;
 if(s.seen&&s.cyc!==CYCLE){S.t0=now()-(S.bill||0)*CYCLE-1000;if(S.loan)S.loan.start=now()-S.loan.k*CYCLE-1000}
 if(!s.seen){S.bill=Math.floor(Math.max(0,now()-S.t0)/CYCLE);if(S.loan)S.loan.start=now()-S.loan.k*CYCLE}}}catch(e){}
 S.plots.forEach(p=>{if(p.c&&!p.rot)p.rot=p.end+CROPS[p.c].rot*1000})}
const save=()=>{store.set(KEY,JSON.stringify(S))};
const used=()=>Object.values(S.inv).reduce((a,b)=>a+b,0);
const has=o=>Object.entries(o).every(([k,v])=>(S.inv[k]||0)>=v);
const take=o=>{for(const k in o)S.inv[k]-=o[k]};
const give=(k,q)=>{if(used()+q>S.cap){toast('Амбар полон! Продай или улучши 🏚️');return false}S.inv[k]=(S.inv[k]||0)+q;return true};
const fmt=o=>Object.entries(o).map(([k,v])=>ITEMS[k].i+v).join(' ');
function addXP(n){const was=S.lv;S.xp+=n;while(S.xp>=S.lv*60){S.xp-=S.lv*60;S.lv++;toast('🎉 Уровень '+S.lv+'!');beep(880,.3)}
}


/* ================= ЯЗЫКИ: RU / Qaraqalpaqsha ================= */
let lang='ru';
const QQ_RE=[
 [/за (\d+) сек/g,'$1 sekundta'],[/(\d+) сек/g,'$1 sek'],[/(\d+)с(?![а-я])/g,'$1s'],
 [/с уровня (\d+)/g,'$1-dárejeden'],[/🎉 Уровень (\d+)!/g,'🎉 $1-dáreje!']];
const QQ=Object.entries({
'Пшеница':'Biyday',
'Обычный вечер в большом городе. В кармане у него — последние монеты.':'Úlken qalada oddiy keshte. Qaltasında — aqırǵı tıyınları ǵana.',
'Он зашёл в агентство недвижимости. Просто посмотреть объявления — из любопытства.':'Ol múlik agentligine kirdi. Tek ǵana jarnamalardı kóriw ushın — qızıǵıwshılıqtan.',
'Агент протянул бумаги: подпись здесь, подпись там… И вот ферма куплена — за последние деньги!':'Agent qaǵazlardı usındı: mına jerge qol qoy, mına jerge qol qoy… Hám mine ferma satıp alındı — aqırǵı pulǵa!',
'Он хотел только посмотреть, а в итоге купил целую ферму. Денег не осталось. Пути назад нет.':'Ol tek kóriwdi qáledi, al nátiyjede pútkil ferma satıp aldı. Pul qalmadı. Artqa jol joq.',
'И вот он едет из города на свою ферму. Теперь ему придётся там работать.':'Mine, ol qaladan óz fermasına qaray ketip baratır. Endi ol jerde islewine tuwra keledi.',
'Новая жизнь начинается здесь. Сажай урожай, заводи животных и не влезай в долги!':'Jańa turmıs mına jerden baslanadı. Egis eg, haywanlar baq hám qarızǵa batpa!',
'Я только посмотрю 🙂':'Men tek qarap kóreyin 🙂','Подписать здесь':'Mına jerge qol qoy','Подпишите здесь! 😁':'Mına jerge qol qoyıń! 😁','ПРОДАНО!':'SATILDI!','ПРОДАЁТСЯ':'SATILADI','ФЕРМА!':'FERMA!','Моя ферма':'Meniń fermam',
'Пропустить':'Ótkiziw','Далее':'Keyingi','Назад':'Artqa','Начать игру':'Oyındı baslaw','Закрыть':'Jabıw','Поехали!':'Barayıq!','3D-ферма':'3D ferma',
'Как играть':'Qalay oynaladı','Справка':'Anıqlama','Как мы сюда попали':'Biz bul jerge qalay keldik','Посмотреть стартовый фильм заново':'Baslanǵısh filmdi qaytadan kóriw','Смотреть':'Kóriw','Инструкция':'Nusqawlıq','Открыть':'Ashıw',
'Управление':'Basqarıw','Стройки и амбар':'Qurılıslar hám qoyma','Деньги и долги':'Aqsha hám qarızlar','Коллекторы и беды':'Kollektorlar hám apatshılıqlar',
'Одним пальцем двигай карту, двумя — приближай.':'Bir barmaq penen kartanı jıljıt, eki barmaq penen jaqınlastır.',
'Кнопки ↺ ↻ поворачивают камеру.':'↺ ↻ túymeleri kamerani buradı.',
'👁️ — прогулка от первого лица: левый палец ходит, правый смотрит.':'👁️ — birinshi betten gezip shıǵıw: sol barmaq júredi, oń barmaq qaraydı.',
'Тап по зданию, грядке или животным открывает действие.':'Imaratqa, atızǵa yamasa haywanǵa bas — háreket menyusı ashıladı.',
'💾 — сохранение: экспорт и импорт прогресса.':'💾 — saqlaw: nátiyjeni eksport hám import etiw.',
'Тапни грядку и выбери, что посадить: пшеница, кукуруза, морковь, клубника.':'Atızǵa bas hám ne egiwdi tańla: biyday, mákke, geshir, qulpınay.',
'Дождись роста и собери урожай — тапни по грядке.':'Ósiwin kút hám zúráátın jıynap al — atızǵa bas.',
'Урожай портится через двадцать секунд после созревания — не опаздывай!':'Zúráát pisip bolǵannan keyin jigirma sekundtan soń shiriydi — keshikpe!',
'«Засеять» в меню 🌾 сажает сразу на все пустые грядки.':'🌾 menyudaǵı «Egiw» barlıq bos atızlarǵa birden egedi.',
'Покорми животное — через время получишь молоко, яйца или шерсть. Тапни по загону, чтобы собрать.':'Haywandı azıqlandır — biraz waqıttan keyin sút, máyek yamasa jún alasań. Jıynaw ushın qoraǵa bas.',
'После нескольких продуктов животное заболевает 🤒. Купи лекарство 💊 вовремя, иначе оно умрёт.':'Bir neshe ónimnen keyin haywan awırıp qaladı 🤒. Dárini 💊 waqtında satıp al, bolmasa ol óledi.',
'Цеха делают печенье, сыр и попкорн из твоих продуктов.':'Cexlar seniń ónimlerińnen pechenye, sır hám popkorn tayarlaydı.',
'Амбар хранит всё. Когда он полон — продавай или расширяй.':'Qoyma hámmesin saqlaydı. Tolsa — sat yamasa keńeyt.',
'Новые огороды и загоны открываются с уровнем.':'Jańa baqshalar hám qoralar dáreje menen ashıladı.',
'Заказы платят лучше, чем продажа из амбара.':'Buyırtpalar qoymadan satıwdan kóbirek tóleydi.',
'Выполняй их за монеты и опыт. Опыт даёт новые уровни и открытия.':'Olardı aqsha hám tájiriybe ushın orınla. Tájiriybe jańa dárejeler hám múmkinshilikler beredi.',
'Каждый день (пять минут) приходит СМС за коммуналку и кредит.':'Hár kúni (bes minut) kommunal hám kredit ushın SMS keledi.',
'«Подтвердить» — оплатить. «Отклонить» — и придут коллекторы.':'«Tastıyıqlaw» — tólew. «Qabıllamaw» — hám kollektorlar keledi.',
'Банк 🏦 даёт кредит под двадцать процентов.':'Bank 🏦 jigirma procent penen kredit beredi.',
'За неоплату коллекторы забирают животное — это предупреждение.':'Tólenbegeni ushın kollektorlar haywandı alıp ketedi — bul eskertiw.',
'Два предупреждения терпят. Третье — банкротство, игра начнётся заново.':'Eki eskertiw keshiriledi. Úshinshisi — bankrot, oyın qaytadan baslanadı.',
'Иногда случаются беды: буря, пожар, лиса… Держи запас монет!':'Ayırım waqıtlarda apatshılıqlar boladı: dawıl, órt, tülki… Aqsha zapasın saqla!','Отклонить':'Qabıllamaw',
'Коммунальные услуги':'Kommunal xızmetler','Списание за день':'Kúnlik tólem','Платёж по кредиту':'Kredit tólemi','Подтвердить':'Tastıyıqlaw','Новое СМС':'Jańa SMS','Оплачено':'Tólendi',
'Коллекторы!':'Kollektorlar!','Не оплачено, а забрать у тебя нечего.':'Tólenbedi, al alıp ketetuǵın hesh nárse joq.','Не оплачено':'Tólenbedi','Двое в костюмах забрали животное':'Kostyumlı eki adam haywandı alıp ketti',
'Предупреждения':'Eskertiwler','Предупреждение':'Eskertiw','Следующий раз — банкрот!':'Kelesi ret — bankrot!','Третье предупреждение.':'Úshinshi eskertiw.',
'Третий раз — банкрот. За каждое предупреждение забирают животное.':'Úshinshi ret — bankrot. Hár eskertiwde bir haywandı alıp ketedi.',
'Заработай до СМС, иначе придут коллекторы':'SMS kelgenshe aqsha tap, bolmasa kollektorlar keledi',
'В конце дня приходит СМС: подтверди оплату вовремя, иначе придут коллекторы. Пока игра закрыта, дни не идут.':'Kún aqırında SMS keledi: tólemdi waqtında tastıyıqla, bolmasa kollektorlar keledi. Oyın jabıq waqıtta kúnler ótpeydi.',
'Ставка 20%. Лимит растёт с уровнем. Один день = день + ночь (5 минут). Платёж приходит в СМС: подтверди его вовремя, иначе придут коллекторы.':'Stavka 20%. Limit dáreje menen ósedi. Bir sutka = kún + tún (5 minut). Tólem SMS arqalı keledi: waqtında tastıyıqla, bolmasa kollektorlar keledi.',
'Добавится к следующему платежу':'Keyingi tólemge qosıladı',
'Лечить':'Emlew','Больна!':'Awırıp qaldı!','Вылечено':'Sawaydı','больны':'awırıwshılar','Загон пуст':'Qora bos','сгнило':'shirigen','Собрать / убрать':'Jıynaw / tazalaw',
'Заболело животное':'Haywan awırıp qaldı','Лечи срочно':'Tez emle','Умерло животное':'Haywan óldi','Урожай сгнил':'Zúráát shirip ketti',
'Буря!':'Dawıl!','Ураган разрушил посевы.':'Dawıl egislikti buzdı.','Погибло грядок':'Joq bolǵan atızlar',
'Лиса!':'Tülki!','Лиса забралась в курятник и утащила курицу.':'Tülki tawıqxanaǵa kirip, bir tawıqtı alıp ketti.',
'Пожар!':'Órt!','Загорелся цех':'Cex órtendi','Партия потеряна.':'Partiya joǵaldı.','Ремонт':'Remont',
'Грызуны!':'Kemiriwshiler!','Крысы испортили запасы в амбаре.':'Alalar qoymadaǵı zapaslardı buzdı.','Потеряно':'Joǵaldı',
'Налоговая проверка!':'Salıq tekseriwi!','Налоговая проверка нашла нарушения.':'Salıq tekseriwi buzıwshılıqlardı tabadı.','Штраф':'Jarıyma',
'Засуха!':'Qurǵaqshılıq!','Грядки пересохли. Всё растёт медленнее.':'Atızlar qurıp qaldı. Hámme nárse ásteri ósedi.','Все посевы задержались.':'Barlıq egisler keshikti.',
'Эпидемия!':'Epidemiya!','В загоне вспыхнула болезнь.':'Qorada keselilik tarqaldı.','Заболело':'Awırıdı','Срочно лечи!':'Tez emle!','Понятно':'Túsinikli','Левый палец — идти, правый — смотреть. 🚪 — выйти':'Sol barmaq — júriw, oń barmaq — qaraw. 🚪 — shıǵıw',
'Коммуналка':'Kommunal tólem','Дом и свет':'Úy hám jaqtılıq','Вода для грядок':'Atızlar ushın suw','Уход за животными':'Haywanlardı baǵıw','Электричество цехов':'Cexlar elektri',
'Денег не хватает!':'Aqsha jetpeydi!','Заработай до списания, иначе банкротство':'Tólemge shekem aqsha tap, bolmasa bankrot bolasań','в день':'kúnine',
'Списывается в конце каждого дня. Пока игра закрыта, дни не идут.':'Hár kún aqırında alınadı. Oyın jabıq waqıtta kúnler ótpeydi.',
'Ставка 20%. Лимит растёт с уровнем. Один день = день + ночь (5 минут). Если после списания баланс уйдёт в минус, ты банкрот.':'Stavka 20%. Limit dáreje menen ósedi. Bir sutka = kún + tún (5 minut). Tólemnen keyin balans minusqa ketse, bankrot bolasań.',
'Банкрот!':'Bankrot!','Баланс ушёл в минус':'Balans minusqa ketti','Ферму забрали за долги.':'Ferma qarızlar ushın alıp qoyıldı.','Ты продержался дней':'Shıdaǵan kúnleriń','Уровень:':'Dáreje:','Начать заново':'Qaytadan baslaw',
'Опасная зона':'Qáwipli bólim','Сбросить данные?':'Maǵlıwmatlardı óshireyik pe?','Сбросить данные':'Maǵlıwmatlardı óshiriw',
'Весь прогресс удалится: монеты, уровень, постройки, животные. Вернуть будет нельзя.':'Barlıq nátiyje óshedi: aqsha, dáreje, qurılıslar, haywanlar. Qaytarıp bolmaydı.',
'Данные сброшены':'Maǵlıwmatlar óshirildi','Сбросить':'Óshiriw','Отмена':'Biykarlaw',
'День':'Kún','Банк':'Bank','Списано по кредиту':'Kredit ushın alındı','Кредит полностью погашен!':'Kredit tolıq jabıldı!','Кредит получен':'Kredit alındı',
'Сумма':'Summa','Срок закончился':'Múddet tamam boldı','Срок':'Múddet','Взять кредит':'Kredit alıw',
'Ставка 20%. Лимит растёт с уровнем. Один день = день + ночь (5 минут). Дни идут и когда игра закрыта.':'Stavka 20%. Limit dáreje menen ósedi. Bir sutka = kún + tún (5 minut). Oyın jabıq bolsa da kúnler óte beredi.',
'Активный кредит':'Aktiv kredit','Взято':'Alındı','Всего вернуть':'Jámi qaytarıw','Выплачено':'Tólendi','Осталось':'Qaldı','Прошло дней':'Ótken kúnler',
'Следующее списание':'Keyingi tólem','через':'qalǵan waqıt:','Просрочено':'Múddeti ótken','Спишется автоматически, как только появятся монеты':'Aqsha túsiwden avtomat alınadı',
'Погасить сейчас':'Házir jabıw','дней:':'kún:','Вернуть':'Qaytarıw','Проценты':'Procentler','Списание в день':'Kúnlik tólem','Клубника':'Qulpınay',
'Сначала построй огород':'Aldın mına baqshanı qur:','+16 грядок':'+16 atız',
'Сохранение':'Saqlaw','Экспорт':'Eksport','Импорт':'Import','Если файл не скачался, используй «Копировать»':'Fayl júklenbese, «Kóshiriw» túymesin bas',
'Код скопирован':'Kod kóshirildi','Выдели код и скопируй вручную':'Kodtı belgilep, qolda kóshir','Копировать':'Kóshiriw','Скачать файл':'Fayldı júklew','Выбрать файл':'Fayl tańlaw','Загрузить':'Júklew',
'Код неверный':'Kod qáte','Текущий прогресс заменится. Нажми ещё раз':'Házirgi nátiyje almasadı. Jáne bir ret bas','Прогресс загружен':'Nátiyje júklendi','Кукуруза':'Mákke','Морковь':'Geshir','Молоко':'Sút','Яйцо':'Máyek','Шерсть':'Jún','Печенье':'Pechenye','Сыр':'Sır','Попкорн':'Popkorn',
'Курятник':'Tawıqxana','Курица':'Tawıq','Коровы':'Sıyırlar','Корова':'Sıyır','Овцы':'Qoylar','Овца':'Qoy',
'Печеньковая':'Pechenye cexı','Сыроварня':'Sır cexı','Попкорн-цех':'Popkorn cexı',
'Огород':'Baqsha','Амбар полон! Продай или улучши':'Qoyma toldı! Sat yamasa keńeyt','Амбар':'Qoyma','Животные':'Haywanlar','Стройки':'Qurılıslar','Заказы':'Buyırtpalar',
'Не хватает монет':'Aqsha jetpeydi','Нужен корм':'Jem kerek','Новая грядка':'Jańa atız','Открыть грядку':'Atızdı ashıw','Больше места для урожая':'Zúráát ushın kóbirek orın',
'Растёт…':'Ósip atır…','Готово к сбору':'Jıynawǵa tayar','Готово!':'Tayar!','Готово':'Tayar','Собрать все':'Bárin jıynaw','Собрать':'Jıynaw',
'Что посадить?':'Ne egemiz?','урожай':'zúráát','Засеять все пустые':'Barlıq bos atızǵa egiw','Засеять':'Egiw',
'Грядок открыто':'Ashıq atızlar','Пустых грядок':'Bos atızlar','за грядку':'hár atızǵa',
'Занято':'Bánt','Цена':'Bahası','Продать 1':'1 satıw','Все':'Bári','Пока пусто. Собери урожай!':'Házirshe bos. Zúráát jıyna!',
'Построить загон + 1 животное':'Qora qurıw + 1 haywan','Корм':'Jem','Голодная':'Ash','голодны':'ash','Работает…':'Islep atır…','Забрать':'Alıw',
'Кормить всех':'Bárin azıqlandırıw','Кормить':'Azıqlandırıw','Не на всех хватило корма':'Jem hámmesine jetpedi',
'Готовится…':'Tayarlanıp atır…','Готовить':'Tayarlaw','свободно':'bos',
'Награда':'Sıylıq','опыта':'tájiriybe','У тебя':'Sende bar','Отдать':'Beriw','Заказы платят больше, чем продажа из амбара':'Buyırtpalar qoymadan satıwǵa qaraǵanda kóbirek tóleydi',
'Построено':'Qurıldı','Заказ выполнен!':'Buyırtpa orınlandı!','Ур.':'Dár.',
'Он давно мечтал о своей ферме. Накопил денег и пошёл в агентство недвижимости.':'Ol uzaq waqıt óz fermasın arman etti. Aqsha jıynap, múlik agentligine bardı.',
'Риелтор с улыбкой показал отличную ферму — как раз по его бюджету.':'Rieltor jılmayıp, onıń byudjetine say keletuǵın jaqsı fermanı kórsetti.',
'От радости он купил её за последние деньги. А риелтор, улыбаясь, сказал: «Продано!»':'Quwanıshınan ol onı aqırǵı pulǵa satıp aldı. Al rieltor jılmayıp: «Satıldı!» dedi.',
'И вот он с радостью едет на свою новую ферму.':'Mine, ol quwanıp jańa fermasına ketip baratır.',
'Но на месте его ждал полный бардак: сломанные заборы и амбар с разрушенной крышой!':'Biraq ol jerde tolıq tártipsizlik kútip turdı: buzılǵan qorshawlar hám tóbesi qulaǵan ambar!',
'Риелтор не берёт трубку, а денег больше нет. Остаётся одно: самому всё починить и начать новую жизнь!':'Rieltor telefondı almaydı, al aqsha endi joq. Bir-aq jol qaldı: hámmesin ózi jóndep, jańa turmıs baslaw!',
'Он поднял фото с идеальной фермой — а за ним ждал полный бардак: сломанные заборы и амбар без крыши!':'Ol ıdeal ferma súwretin kóterdi — al onıń artında tolıq tártipsizlik kútip turdı: buzılǵan qorshawlar hám tóbesiz ambar!',
'Мои сбережения':'Jıynaǵan aqsham',
'Ищу ферму':'Ferma izleymen',
'Есть отличный вариант!':'Júdá jaqsı variant bar!',
'Ура! Ферма моя!':'Ura! Ferma meniki!',
'Продано!':'Satıldı!',
'Еду на свою ферму!':'Óz fermama baratırman!',
'Что это?!':'Bul ne?!',
'Алло? Алло?!':'Allo? Allo?!',
'Не берёт трубку…':'Telefondı almaydı…',
'Придётся чинить самому':'Ózim jóndewime tuwra keledi',
'Ремонт фермы: ':'Ferma remontı: ',
'Сначала почини ферму!':'Aldın ferma jóndep al!',
'Нажимай на сломанное: заборы и крыша амбара':'Buzılǵanǵa bas: qorshawlar hám ambar tóbesi',
'Починено!':'Jóndeldi!',
'Почини ферму':'Fermanı jóndep al',
'Нажимай на сломанные заборы и крышу амбара: каждое нажатие — удар молотком. Починишь всё — начнётся игра.':'Buzılǵan qorshawlar hám ambar tóbesine bas: hár basıw — bir ursıw. Hámmesin jóndesen, oyın baslanadı.',
'За работу':'Jumısqa',
'Ферма как новая!':'Ferma jańadaı!',
'Начать работу':'Jumıstı baslaw',
'Заборы стоят, у амбара снова есть крыша. Новая жизнь начинается!':'Qorshawlar turıptı, ambardıń tóbesi qayta bar. Jańa turmıs baslanadı!',
'Теперь всё по-взрослому':'Endi hámme nárse úlkenshe',
'С 4 уровня начинается настоящая сложность: урожай портится, животные болеют, случаются происшествия, а коммуналки выросли. Удачи, профессионал!':'4-dárejeden haqıyqıy qıyınshılıq baslanadı: zúráát buzıladı, haywanlar awıradı, waqıyalar boladı, kommunal tólemler ósti. Sáttilik, professional!',
'Вставить':'Qoyıw','Поделиться':'Bólisiw'
}).sort((a,b)=>b[0].length-a[0].length);
const trC=new Map();
function tr(s){if(lang=='ru'||!s)return s;const c=trC.get(s);if(c!==undefined)return c;const o=s;for(const[r,v]of QQ_RE)s=s.replace(r,v);for(const[a,b]of QQ)s=s.split(a).join(b);if(trC.size>3000)trC.clear();trC.set(o,s);return s}
function applyLang(){}

/* ================= ЗВУК ================= */
let muted=false;
function beep(f=520,d=.12){if(muted)return;try{host.beep&&host.beep(f,d)}catch(e){}}
function toast(m){ui.toast=tr(m);ui.toastId++;emit()}

/* ================= WEBGL ================= */
let gl=null,aP,aC,uM,uT;const cv={width:1,height:1};
function sh(t,s){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
let staticBuf=null,staticN=0,dirty=true,dynBuf=null;
function initGL(g){gl=g;
 const pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec3 c;uniform mat4 m;varying vec3 v;void main(){v=c;gl_Position=m*vec4(p,1.);}`));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 v;uniform vec3 t;void main(){gl_FragColor=vec4(v*t,1.);}`));
 gl.linkProgram(pr);gl.useProgram(pr);
 aP=gl.getAttribLocation(pr,'p');aC=gl.getAttribLocation(pr,'c');uM=gl.getUniformLocation(pr,'m');uT=gl.getUniformLocation(pr,'t');
 gl.enableVertexAttribArray(aP);gl.enableVertexAttribArray(aC);gl.enable(gl.DEPTH_TEST);
 staticBuf=gl.createBuffer();dynBuf=gl.createBuffer();
 cine.mainBuf=gl.createBuffer();cine.altBuf=gl.createBuffer();cine.glowBuf=gl.createBuffer();
 dirty=true}
let V=[],O=[0,0,0,0,1]; // x,y,z,rot,scale
let F32=new Float32Array(1<<16);
function f32(a){const n=a.length;if(n>F32.length)F32=new Float32Array(Math.max(n,F32.length*2));for(let i=0;i<n;i++)F32[i]=a[i];return F32.subarray(0,n)}
const L=(()=>{const l=[.45,.85,.3],d=Math.hypot(...l);return l.map(x=>x/d)})();
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
function tri(a,b,c,col){
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;
 const k=.58+.48*Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2])/l),r=col[0]*k,g=col[1]*k,bb=col[2]*k;
 V.push(a[0],a[1],a[2],r,g,bb,b[0],b[1],b[2],r,g,bb,c[0],c[1],c[2],r,g,bb);}
function W(x,y,z){const s=O[4],co=Math.cos(O[3]),si=Math.sin(O[3]);x*=s;y*=s;z*=s;return[O[0]+x*co+z*si,O[1]+y,O[2]-x*si+z*co]}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
function box(x,y,z,w,h,d,color){ // y = низ
 const c=hex(color),a=x-w/2,b=x+w/2,e=y,f=y+h,g=z-d/2,i=z+d/2;
 const p=[W(a,e,g),W(b,e,g),W(b,f,g),W(a,f,g),W(a,e,i),W(b,e,i),W(b,f,i),W(a,f,i)];
 quad(p[4],p[5],p[6],p[7],c);quad(p[1],p[0],p[3],p[2],c);quad(p[5],p[1],p[2],p[6],c);quad(p[0],p[4],p[7],p[3],c);quad(p[7],p[6],p[2],p[3],c);}
function cyl(x,y,z,r,h,color,r2=r,n=10){const c=hex(color);
 for(let k=0;k<n;k++){const A=k/n*6.2832,B=(k+1)/n*6.2832;
  const a=W(x+Math.cos(A)*r,y,z+Math.sin(A)*r),b=W(x+Math.cos(B)*r,y,z+Math.sin(B)*r),
        d=W(x+Math.cos(A)*r2,y+h,z+Math.sin(A)*r2),e=W(x+Math.cos(B)*r2,y+h,z+Math.sin(B)*r2);
  quad(a,d,e,b,c);if(r2>0)tri(W(x,y+h,z),e,d,c);}}
function roof(x,y,z,w,h,d,color,wall){const c=hex(color),a=x-w/2,b=x+w/2,g=z-d/2,i=z+d/2;
 const A=W(a,y,g),B=W(b,y,g),C=W(b,y,i),D=W(a,y,i),E=W(x,y+h,g),F=W(x,y+h,i);
 quad(D,F,E,A,c);quad(B,E,F,C,c);const q=hex(wall);tri(D,C,F,q);tri(B,A,E,q);}
function at(x,z,rot,fn,y=0,s=1){const o=O;O=[x,y,z,rot,s];fn();O=o}

/* ================= СЦЕНА ================= */
const GARD=[{x:0,z:0},{x:-13.6,z:0,price:5500,lv:4},{x:-13.6,z:12,price:12000,lv:6}];
const plotPos=i=>{const g=GARD[i>>4],j=i&15;return[g.x-10.2+(j%4)*2.3,g.z-8.2+(j/4|0)*2.3]};
const gardens=()=>S.plots.length/16;
const PENS={chicken:{x:7.5,z:-7.5,w:7,d:6},cow:{x:8,z:1.5,w:8,d:7},sheep:{x:8,z:10,w:8,d:6}};
const FPOS={bakery:[-9.5,6],cheese:[-3.5,10.5],popcorn:[-10,13]};
const BARN=[-1,-13.6];
const REP_ROOF=14,REP_FENCE=5;
const REPS=[{id:'roof',need:REP_ROOF,x:BARN[0],y:4.6,z:BARN[1]+1},
 ...[['chicken','L'],['chicken','F'],['cow','L'],['cow','B'],['cow','F']].map(([k,s])=>{const p=PENS[k],h=s=='L'||s=='R';
  return{id:k+'_'+s,need:REP_FENCE,x:s=='L'?p.x-p.w/2:s=='R'?p.x+p.w/2:p.x,y:1.5,z:s=='B'?p.z-p.d/2:s=='F'?p.z+p.d/2:p.z,b:h?[p.x+(s=='L'?-p.w/2:p.w/2)-.9,0,p.z-p.d/2-.3,p.x+(s=='L'?-p.w/2:p.w/2)+.9,1.6,p.z+p.d/2+.3]:[p.x-p.w/2-.3,0,p.z+(s=='B'?-p.d/2:p.d/2)-.9,p.x+p.w/2+.3,1.6,p.z+(s=='B'?-p.d/2:p.d/2)+.9]}})];
REPS[0].b=[BARN[0]-3.3,2.6,BARN[1]-2.5,BARN[0]+3.3,5.6,BARN[1]+2.5];
const repP=id=>S.rep?(S.rep[id]||0):9999,repDone=()=>REPS.filter(r=>repP(r.id)>=r.need).length;
function repIntro(){if(S.rep)modal('🔨','Почини ферму','Нажимай на сломанные заборы и крышу амбара: каждое нажатие — удар молотком. Починишь всё — начнётся игра.','За работу',()=>{})}
function doRep(r){if(!S.rep||repP(r.id)>=r.need)return;S.rep[r.id]=repP(r.id)+1;dirty=true;
 burst(r.x,r.y,r.z,0xc99a5b);beep(200+Math.random()*120,.09);
 if(repP(r.id)>=r.need){burst(r.x,r.y+.5,r.z,0xffd000);beep(700,.2);toast('✅ Починено!')}
 if(repDone()>=REPS.length){S.rep=null;dirty=true;save();hud();setTimeout(()=>modal('🏡','Ферма как новая!','Заборы стоят, у амбара снова есть крыша. Новая жизнь начинается!','Начать работу',()=>{}),700)}
 hud()}
let T=[],OBS=[];
function tree(x,z,s){at(x,z,x,()=>{cyl(0,0,0,.22,1.2,0x8a5a2b);cyl(0,.9,0,1.3,1.8,0x3f9a3a,0,7);cyl(0,1.9,0,1,1.6,0x4fb043,0,7);cyl(0,2.9,0,.65,1.3,0x63c14e,0,7)},0,s)}
function lot(x,z,w,d){box(x,.01,z,w,.08,d,0xcdbb8c);
 for(const a of[-1,1])for(const b of[-1,1])box(x+a*(w/2-.2),0,z+b*(d/2-.2),.16,.8,.16,0xf29b1d);
 box(x,0,z,.14,1.4,.14,0x8a5a2b);box(x,1.1,z,1.5,.8,.18,0xffd84d)}
const RSLICE=[3,7,1,9,5,0,8,2,6,4];
function barnRoof(st){if(st>=1){roof(0,3,0,6.3,2.2,4.6,0x7b2a25,0xd63c31);return}
 const n=Math.floor(st*10),b=0x5a3a1c;box(0,5.0,0,.25,.2,4.7,b);
 for(const z of[-2,-.7,.7,2]){box(0,3,z,6.1,.16,.16,b);box(0,3,z,.16,2.1,.16,b)}
 for(let j=0;j<10;j++)if(RSLICE.indexOf(j)<n)roof(0,3,-2.07+j*.46,6.3,2.2,.46,0x7b2a25,0xd63c31)}
function ruinDebris(ox,oz,st){const n=Math.floor(st*10);
 for(let j=0;j<10;j++)if(RSLICE.indexOf(j)>=n)at(ox-4.4+j*.85,oz+3.4+(j%3)*.5,j*2.1,()=>roof(0,0,0,3,.55,.46,0x7b2a25,0x7b2a25))}
function ruinJunk(ox,oz){for(const[x,z,r]of[[-5,3.2,.4],[2.5,3.6,1.2],[-3,4.3,2.2],[4.6,4.4,.2],[6.5,-1,1.4],[-6.5,-2.5,.9],[0,5.1,.7]])at(ox+x,oz+z,r,()=>{box(0,0,0,1.8,.12,.25,0xa9834d);box(.3,.12,.1,1.2,.1,.22,0x8a6a3a)});
 for(const[x,z]of[[-4,4],[3.3,3.1],[5.5,3.4]])at(ox+x,oz+z,x,()=>{cyl(0,0,0,.4,.5,0x7a5530,.4,8)})}
function fside(p,s,st){const c=0xc99a5b,x0=p.x-p.w/2,x1=p.x+p.w/2,z0=p.z-p.d/2,z1=p.z+p.d/2,h=s=='L'||s=='R',n=h?3:4,len=h?p.d:p.w,
 cx=s=='L'?x0:s=='R'?x1:p.x,cz=s=='B'?z0:s=='F'?z1:p.z;
 for(let i=0;i<=n;i++){const u=-len/2+len*i/n,px=h?cx:cx+u,pz=h?cz+u:cz;
  if(st>0)box(px,0,pz,.22,1,.22,c);else if(i%2==0)box(px,0,pz,.22,.3+(i%3)*.15,.22,c);
  if(st==0&&i<n)at(px+(h?.5:.2),pz+(h?.2:.6),i*1.7+x0,()=>box(0,0,0,len/n*.8,.1,.12,c))}
 if(st==2)for(const y of[.4,.75])box(cx,y,cz,h?.1:len,.12,h?len:.1,c);
 else if(st==1)box(cx,.4,cz,h?.1:len,.12,h?len:.1,c)}
const fstage=(k,s)=>{const id=k+'_'+s;if(!S.rep||!REPS.some(r=>r.id==id))return 2;const v=S.rep[id]||0;return v>=REP_FENCE?2:v>=2?1:0};
function fence(p,k){for(const s of['L','R','B','F'])fside(p,s,fstage(k,s))}
const roofSt=()=>S.rep?Math.min(1,(S.rep.roof||0)/REP_ROOF):1;
function barn(st=1){
 box(0,0,0,5.6,3,4,0xd63c31);barnRoof(st);
 box(0,0,2.02,2.1,2.2,.12,0xfff3dc);box(0,.1,2.1,1.8,2,.08,0x8a3a26);box(0,.1,2.16,.12,2,.05,0xfff3dc);box(0,3.4,2.32,.9,.8,.1,0xfff3dc);
 cyl(4.1,0,-.5,1.2,4.8,0xcfd8dc,1.2,14);cyl(4.1,4.8,-.5,1.3,1.2,0x8fa3ad,0,14);
 for(let k=0;k<3;k++)box(-3.6,k*.6,1.4-k*.25,1.3,.6,.9,0xf2cc4f);}
function house(kind){
 if(kind=='bakery'){box(0,0,0,4.4,2.7,3.6,0xffe0b2);roof(0,2.7,0,5,1.8,4.2,0xb5653a,0xffe0b2);box(1.3,2.7,-.8,.6,2.3,.6,0x9c4b3a);
  box(0,0,1.82,1,1.7,.1,0x6d3b1f);box(-1.4,1,1.82,.9,.8,.1,0x7fd3f0);box(1.4,1,1.82,.9,.8,.1,0x7fd3f0);
  at(O[0],O[2],0,()=>{},0);box(0,4.5,0,.16,.5,.16,0x6d3b1f);
  cyl(0,5,0,1,.32,0xd99a4e,1,14);for(const[a,b]of[[-.4,.3],[.35,.4],[0,-.45],[.5,-.2],[-.55,-.25]])box(a,5.3,b,.22,.1,.22,0x4a2412);}
 if(kind=='cheese'){box(0,0,0,4.2,2.6,3.6,0xeaf4ff);roof(0,2.6,0,4.8,1.7,4.2,0x3d7cc9,0xeaf4ff);
  box(0,0,1.82,1,1.7,.1,0x2b4f80);box(-1.35,1,1.82,.9,.8,.1,0xffd84d);box(1.35,1,1.82,.9,.8,.1,0xffd84d);
  box(0,4.3,0,1.9,1,1.3,0xffcf33);box(-.4,5.3,0,.35,.08,.35,0xd99a00);box(.5,5.3,.25,.28,.08,.28,0xd99a00);}
 if(kind=='popcorn'){for(let k=0;k<6;k++)box(-1.875+k*.75,0,0,.75,2.8,3.4,k%2?0xffffff:0xe63946);
  box(0,2.8,0,5,.35,4,0xffd84d);box(0,.8,1.72,2.4,1.2,.1,0x3a2b22);
  for(let k=0;k<9;k++)box(Math.sin(k*2.3)*1.2,3.15,Math.cos(k*1.7)*.9,.7,.5+k%3*.3,.7,k%2?0xfff6c8:0xffe27a);}
}
const BANK=[-4,17.2];
const LAMPS=[[2.75,-7],[2.75,0],[2.75,7.5],[2.75,14],[-4,2.8],[-12.5,2.8]];
function bank(){
 box(0,0,0,5,.3,3.8,0xb8bec6);box(0,.3,-.3,4.4,2.8,2.8,0xf4efe2);
 for(let k=0;k<4;k++)cyl(-1.8+k*1.2,.3,1.45,.2,2.8,0xffffff,.2,10);
 box(0,3.1,0,5,.35,3.8,0xd9d2bf);roof(0,3.45,0,5,1.3,3.8,0x2e7d5b,0xf4efe2);
 box(0,.3,1.13,1,1.8,.1,0x5a3b1e);
 at(BANK[0],BANK[1],0,()=>{box(0,4.75,0,.16,.45,.16,0x8a6a10);box(0,5.2,0,1.2,1.2,.25,0xffc928);box(0,5.5,.02,.6,.6,.28,0xe0a400)});}
function glow(){V=[];const c=0xffe27a;
 for(const[x,z]of LAMPS)box(x,2.2,z,.6,.55,.6,c);
 const win=(p,l)=>l.forEach(([x,y,z,w,h])=>box(p[0]+x,y,p[1]+z,w,h,.08,c));
 win(BARN,[[0,3.45,2.4,.75,.65]]);win(BANK,[[-1.2,1.3,1.15,.7,.9],[1.2,1.3,1.15,.7,.9]]);
 if(S.fa.bakery.own)win(FPOS.bakery,[[-1.4,1,1.9,.9,.8],[1.4,1,1.9,.9,.8]]);
 if(S.fa.cheese.own)win(FPOS.cheese,[[-1.35,1,1.9,.9,.8],[1.35,1,1.9,.9,.8]]);
 if(S.fa.popcorn.own)win(FPOS.popcorn,[[0,.9,1.8,2.2,1]]);}
function crop(k,g,t,rot){const sw=Math.sin(t*2+O[0])*.04;
 if(rot){for(let a=0;a<3;a++)for(let b=0;b<3;b++)box((a-1)*.58,.3,(b-1)*.58,.12,.2+((a+b)%2)*.12,.12,0x5b4326);return}
 for(let a=0;a<3;a++)for(let b=0;b<3;b++){const x=(a-1)*.58,z=(b-1)*.58,h=.15+g*.85;
  if(k=='wheat'){box(x+sw,.3,z,.1,h,.1,g<1?0x7cc142:0xd9b44a);if(g>.6)box(x+sw*2,.3+h,z,.22,.35,.22,g<1?0xbcd35a:0xf5c531)}
  if(k=='corn'){box(x+sw,.3,z,.13,h*1.35,.13,0x4f9e2f);box(x+sw,.3+h*.6,z,.55,.08,.16,0x69b83e);if(g>.6)box(x+.15+sw,.3+h*.75,z,.22,.45,.22,g<1?0xcfe06a:0xffc300)}
  if(k=='berry'){cyl(x+sw,.3,z,.27,.15+g*.3,0x2f8f2f,.12,6);if(g>.6){const q=g<1?0xc9e07a:0xe8203a;box(x+.2,.38,z+.15,.17,.22,.17,q);box(x-.18,.42,z-.12,.17,.22,.17,q);box(x+sw,.45+g*.3,z,.19,.24,.19,q)}}
  if(k=='carrot'){cyl(x+sw,.3,z,.08,.2+g*.55,0x49a52f,.27,6);if(g>.6)cyl(x,.3,z,.19,g*.35,0xff7a1a,.15,7)}
 }}
function animal(k,m){const b=m.bob,lg=Math.sin(m.ph)*.08*m.mv;
 if(m.sick)box(0,2.4+b+Math.sin(performance.now()/200)*.1,0,.3,.3,.3,0x7ccf3a);
 if(k=='chicken'){box(0,.3+b,0,.5,.45,.7,0xffffff);box(0,.65+b,.35,.34,.45,.34,0xffffff);box(0,1.1+b,.35,.1,.2,.28,0xe63946);box(0,.82+b,.6,.14,.12,.22,0xffa000);box(0,.55+b,-.42,.36,.4,.2,0xe8e8e8);
  box(-.14,0,lg,.09,.32,.09,0xffa000);box(.14,0,-lg,.09,.32,.09,0xffa000);box(-.19,.92+b,.45,.06,.1,.1,0x222222);box(.19,.92+b,.45,.06,.1,.1,0x222222);}
 if(k=='cow'){box(0,.65+b,0,.95,.9,1.75,0xfafafa);box(.49,.95+b,.3,.04,.5,.6,0x222222);box(-.49,.75+b,-.4,.04,.55,.6,0x222222);box(0,1.54+b,-.3,.6,.04,.7,0x222222);
  box(0,1.1+b,1.15,.7,.75,.65,0xfafafa);box(0,1.08+b,1.5,.6,.35,.2,0xf4a6b0);box(-.2,1.55+b,1.48,.1,.1,.06,0x111111);box(.2,1.55+b,1.48,.1,.1,.06,0x111111);
  box(-.3,1.82+b,1.05,.12,.3,.12,0xd8c38f);box(.3,1.82+b,1.05,.12,.3,.12,0xd8c38f);box(0,.5+b,-.35,.45,.2,.45,0xf4a6b0);box(0,.85+b,-.95,.1,.65,.1,0x222222);
  for(const[x,z,s]of[[-.32,.65,1],[.32,.65,-1],[-.32,-.65,-1],[.32,-.65,1]])box(x,0,z+lg*s,.24,.7,.24,0xe8e8e8);}
 if(k=='sheep'){box(0,.55+b,0,1,.9,1.45,0xf5f0e4);box(0,1.45+b,0,.75,.2,1.1,0xfffdf6);box(0,.95+b,.95,.5,.6,.55,0x3b3431);box(0,1.5+b,.9,.55,.22,.5,0xf5f0e4);
  box(-.15,1.3+b,1.24,.1,.1,.06,0xffffff);box(.15,1.3+b,1.24,.1,.1,.06,0xffffff);
  for(const[x,z,s]of[[-.3,.5,1],[.3,.5,-1],[-.3,-.5,-1],[.3,-.5,1]])box(x,0,z+lg*s,.2,.6,.2,0x3b3431);}
}
function buildStatic(){V=[];O=[0,0,0,0,1];
 box(-6,-2.5,1,80,2.25,72,0xb07b45);box(-6,-.25,1,80,.25,72,0x8fd45c);
 for(let k=0;k<220;k++){const x=-6+Math.sin(k*91.7)*38,z=1+Math.cos(k*47.3)*34;box(x,0,z,.5,.03,.5,0x7bc34b)}
 // дорожки
 box(1.5,0,2,1.8,.04,64,0xead9a5);box(-4,0,1.7,12,.04,1.6,0xead9a5);
 // огород
 GARD.forEach((g,j)=>{if(j<gardens())box(g.x-6.75,0,g.z-4.75,9.9,.06,9.9,0xa6de76);else lot(g.x-6.75,g.z-4.75,9.2,9.2)});
 for(let i=0;i<S.plots.length;i++){const[x,z]=plotPos(i),p=S.plots[i];
  box(x,0,z,2.05,.3,2.05,p.open?0x8b5a2b:0x9aae8a);
  if(p.open)for(let r=0;r<3;r++)box(x,.3,z+(r-1)*.58,1.8,.06,.25,0x744720);
  else{box(x,.3,z,.9,.6,.2,0xc99a5b);box(x,.9,z,.45,.4,.16,0x777777)}}
 at(BARN[0],BARN[1],0,()=>barn(roofSt()));if(S.rep){ruinDebris(BARN[0],BARN[1],roofSt());ruinJunk(BARN[0],BARN[1])}at(BANK[0],BANK[1],0,bank);
 for(const[x,z]of LAMPS){box(x,0,z,.16,2.2,.16,0x3c434a);box(x,2.2,z,.55,.5,.55,0xd7dde0);box(x,2.7,z,.75,.14,.75,0x3c434a)}
 for(const k in FPOS){const[x,z]=FPOS[k];if(S.fa[k].own)at(x,z,0,()=>house(k));else lot(x,z,4.6,3.8)}
 for(const k in PENS){const p=PENS[k];if(S.an[k].own){box(p.x,0,p.z,p.w,.05,p.d,k=='chicken'?0xe6cf8e:0xb5e07e);fence(p,k);
   if(k=='chicken'){box(p.x+2.2,0,p.z-1.8,2,1.5,1.7,0xe9a45b);roof(p.x+2.2,1.5,p.z-1.8,2.5,1,2.1,0xc0392b,0xe9a45b);box(p.x+2.2,0,p.z-.92,.7,.9,.08,0x4a2412)}
   else{box(p.x+2.5,0,p.z-p.d/2+.9,2,.5,.8,0x8a5a2b);box(p.x+2.5,.5,p.z-p.d/2+.9,1.8,.12,.6,k=='cow'?0x57b9e8:0xf2cc4f)}
  }else lot(p.x,p.z,p.w,p.d)}
 // пруд
 cyl(-3.3,0,5.2,2.1,.07,0xd9c58a,2.1,20);cyl(-3.3,0,5.2,1.8,.12,0x57b9e8,1.8,20);
 cyl(22,0,24,5.5,.07,0xd9c58a,5.5,26);cyl(22,0,24,5,.12,0x57b9e8,5,26);cyl(-34,0,-26,4.8,.07,0xd9c58a,4.8,24);cyl(-34,0,-26,4.3,.12,0x57b9e8,4.3,24);
 T=[[-16,-17,1.2],[-10,-18,1],[-28,-10,1.1],[-28,-1,.9],[-28,8,1.2],[-27,19,1],[-25,-17,1.1],[-20,19,.9],[-6,19.5,1.1],[1,19,.9],[15,19,1.2],[16,15,.9],[16,6,1.1],[16,-3,1],[15.5,-14,1.2],[8,-17,1],[13,-18,.9],[-5.5,-17,.9],[3.5,15.5,.8]];
 const rn=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)};
 for(let i=0;i<170;i++){const x=-44+rn(i*2+1)*76,z=-33+rn(i*2+2)*68;
  if(x>-31&&x<19&&z>-21&&z<24)continue;if(Math.abs(x-1.5)<2.2)continue;
  if(Math.hypot(x-22,z-24)<7.5||Math.hypot(x+34,z+26)<6.5)continue;T.push([x,z,.8+rn(i+300)*.6])}
 T.forEach(t=>tree(...t));
 const F=[0xff5c8a,0xffe14d,0xffffff,0xb77bff];
 for(let k=0;k<130;k++){const x=-6+Math.sin(k*33.1)*38,z=1+Math.cos(k*17.9)*32;if(GARD.some(g=>x>g.x-12&&x<g.x-1&&z>g.z-10&&z<g.z+.5)||Math.hypot(x-22,z-24)<6||Math.hypot(x+34,z+26)<5.2||Math.abs(x-1.5)<1.2)continue;box(x,0,z,.08,.35,.08,0x3f9a3a);box(x,.35,z,.3,.2,.3,F[k%4])}

 OBS=[[BARN[0]-2.9,BARN[1]-2.1,BARN[0]+2.9,BARN[1]+2.1],[BARN[0]+2.9,BARN[1]-1.8,BARN[0]+5.3,BARN[1]+.8],[BANK[0]-2.5,BANK[1]-1.9,BANK[0]+2.5,BANK[1]+1.9],[-5.3,3.3,-1.3,7.1],[17.4,19.4,26.6,28.6],[-38.8,-30.8,-29.2,-21.2]];
 for(const k in FPOS){if(S.fa[k].own){const[x,z]=FPOS[k];OBS.push([x-2.5,z-2,x+2.5,z+2])}}
 for(const[x,z]of LAMPS)OBS.push([x-.2,z-.2,x+.2,z+.2]);
 for(const t of T)OBS.push([t[0]-.5,t[1]-.5,t[0]+.5,t[1]+.5]);
 for(const k in PENS){if(!S.an[k].own)continue;const p=PENS[k],x0=p.x-p.w/2,x1=p.x+p.w/2,z0=p.z-p.d/2,z1=p.z+p.d/2,e=.15;
  OBS.push([x0-e,z0-e,x1+e,z0+e],[x0-e,z0,x0+e,z1],[x1-e,z0,x1+e,z1],[x0-e,z1-e,p.x-1.3,z1+e],[p.x+1.3,z1-e,x1+e,z1+e]);
  if(k=='chicken')OBS.push([p.x+1.2,p.z-2.65,p.x+3.2,p.z-.95])}
 gl.bindBuffer(gl.ARRAY_BUFFER,staticBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);staticN=V.length/6;dirty=false;}
const blocked=(x,z,r=.35)=>x<-44||x>32||z<-33||z>35||OBS.some(o=>x+r>o[0]&&x-r<o[2]&&z+r>o[1]&&z-r<o[3]);

const walk={on:false,x:1.5,z:3,yaw:.7,pitch:.12,ph:0,bob:0,mv:0};
function person(){const sw=Math.sin(walk.ph)*.22*walk.mv,sk=0xf0c8a0;
 box(-.15,0,sw,.2,.8,.24,0x35508f);box(.15,0,-sw,.2,.8,.24,0x35508f);
 box(0,.8,0,.62,.78,.36,0x4f8fd6);box(0,.8,.01,.5,.5,.38,0x2f5aa8);
 box(-.42,.85,-sw*.8,.17,.66,.2,0xd9473a);box(.42,.85,sw*.8,.17,.66,.2,0xd9473a);
 box(0,1.58,0,.42,.42,.4,sk);box(-.1,1.68,.21,.06,.07,.04,0x222222);box(.1,1.68,.21,.06,.07,.04,0x222222);
 box(0,1.96,0,.9,.06,.9,0xe6c35c);box(0,2.0,0,.5,.24,.5,0xe6c35c);box(0,2.0,0,.52,.07,.52,0xc0392b);}
function suit(sw){box(-.15,0,sw,.2,.8,.24,0x1b1b22);box(.15,0,-sw,.2,.8,.24,0x1b1b22);
 box(0,.8,0,.66,.8,.38,0x2a2a33);box(0,.95,.2,.18,.55,.04,0xffffff);box(0,.9,.23,.08,.45,.04,0xc0392b);
 box(-.43,.85,-sw*.8,.17,.66,.2,0x2a2a33);box(.43,.85,sw*.8,.17,.66,.2,0x2a2a33);
 box(0,1.6,0,.42,.42,.4,0xf0c8a0);box(0,1.85,0,.46,.12,.44,0x111111);box(0,1.68,.21,.34,.09,.05,0x050505)}
const mobs={chicken:[],cow:[],sheep:[]};
function syncMobs(){for(const k in mobs){const p=PENS[k],l=mobs[k];
 while(l.length<S.an[k].list.length){const x=p.x+(Math.random()-.5)*(p.w-3),z=p.z+(Math.random()-.3)*(p.d-3.5);l.push({x,z,tx:x,tz:z,r:Math.random()*6,wait:Math.random()*3,ph:0,bob:0,mv:0})}
 l.length=S.an[k].list.length}}
function updMobs(dt,t){for(const k in mobs){const p=PENS[k];for(const m of mobs[k]){
 const dx=m.tx-m.x,dz=m.tz-m.z,d=Math.hypot(dx,dz);
 if(d<.08){m.mv=0;m.wait-=dt;m.bob=Math.sin(t*2+m.x)*.03;if(m.wait<0){m.tx=p.x+(Math.random()-.5)*(p.w-2.8);m.tz=p.z+.6+(Math.random()-.5)*(p.d-3.4);m.wait=1+Math.random()*4}}
 else{const sp=Math.min(d,dt*(k=='chicken'?1.3:.9));m.x+=dx/d*sp;m.z+=dz/d*sp;m.mv=1;m.ph+=dt*10;m.bob=Math.abs(Math.sin(m.ph))*.07;
  let da=Math.atan2(dx,dz)-m.r;da=Math.atan2(Math.sin(da),Math.cos(da));m.r+=da*Math.min(1,dt*6)}
}}}
const clouds=[0,1,2,3].map(i=>({x:-25+i*14,z:-15+i*9,y:11+i%2*2}));
const parts=[];
function burst(x,y,z,col){for(let k=0;k<14;k++)parts.push({x,y,z,vx:(Math.random()-.5)*5,vy:3+Math.random()*4,vz:(Math.random()-.5)*5,l:1,c:col})}
function buildDyn(t,dt){V.length=0;O[0]=O[1]=O[2]=O[3]=0;O[4]=1;const n=now();
 for(let i=0;i<S.plots.length;i++){const p=S.plots[i];if(!p.c)continue;const[x,z]=plotPos(i);
  const g=Math.min(1,Math.max(0,1-(p.end-n)/(CROPS[p.c].t*1000)));at(x,z,0,()=>crop(p.c,g,t,n>=p.rot))}
 for(const k in mobs)for(const m of mobs[k])at(m.x,m.z,m.r,()=>animal(k,m));
 if(!walk.on)at(walk.x,walk.z,walk.yaw+Math.PI,person);
 if(thugs.on)drawThugs(dt)
 for(const k in FACT){const f=S.fa[k];if(f.own&&f.busy&&n<f.end){const[x,z]=FPOS[k];
  for(let j=0;j<5;j++){const q=(t*.4+j/5)%1,s=.35+q*.7,ox=k=='bakery'?1.3:-1.2,oz=-.8;
   box(x+ox+Math.sin(q*5+j)*.4,4.9+q*3.5,z+oz,s*(1-q*.6),s*(1-q*.6),s*(1-q*.6),0xf1f1f1)}}}
 box(-3.3+Math.sin(t*.5),.12,5.2+Math.cos(t*.5),.55,.3,.8,0xffd84d);box(-3.3+Math.sin(t*.5)+Math.cos(t*.5)*.3,.4,5.2+Math.cos(t*.5)-Math.sin(t*.5)*.3,.32,.35,.32,0xffd84d);
 for(let j=parts.length;j--;){const q=parts[j];q.l-=dt;if(q.l<=0){parts.splice(j,1);continue}q.vy-=12*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const s=.25*q.l;box(q.x,q.y,q.z,s,s,s,q.c)}
}

/* ================= КАМЕРА ================= */
const cam={x:-.5,z:.5,yaw:.7,tyaw:.7,dist:56,pitch:.72};
let VP=new Float32Array(16),W_=0,H_=0;
const cine={on:false,world:false,sc:null,i:0,t:0,cam:null,fired:{},fx:[],frame:null,mainBuf:null,altBuf:null,altN:0,glowBuf:null,mainN:0,glowN:0,saveCam:null,saveWalk:null};
function cineVP(){cine.on?gl.viewport(0,Math.round(cv.height*.3),cv.width,Math.round(cv.height*.7)):gl.viewport(0,0,cv.width,cv.height)}
function resize(w,h,pw,ph){W_=w;H_=h;cv.width=pw;cv.height=ph;if(gl)cineVP()}
let E,R,U,F,TF;
function calcCam(){const wk=walk.on,pt=wk?walk.pitch:cam.pitch,yw=wk?walk.yaw:cam.yaw,cp=Math.cos(pt),sp=Math.sin(pt),cy=Math.cos(yw),sy=Math.sin(yw);
 F=[-sy*cp,-sp,-cy*cp];R=[cy,0,-sy];U=[-sy*sp,cp,-cy*sp];
 E=wk?[walk.x,1.75+walk.bob,walk.z]:[cam.x-F[0]*cam.dist,-F[1]*cam.dist,cam.z-F[2]*cam.dist];TF=Math.tan(wk?.5:.36);
 if(cine.on&&cine.cam){const c=cine.cam;let f=[c.t[0]-c.e[0],c.t[1]-c.e[1],c.t[2]-c.e[2]];const l=Math.hypot(f[0],f[1],f[2])||1;f=f.map(v=>v/l);F=f;
  let r=[-f[2],0,f[0]];const rl=Math.hypot(r[0],r[2])||1;R=[r[0]/rl,0,r[2]/rl];U=[R[1]*F[2]-R[2]*F[1],R[2]*F[0]-R[0]*F[2],R[0]*F[1]-R[1]*F[0]];E=c.e;TF=Math.tan(.4)}
 const a=cine.on?W_/(H_*.7):W_/H_,f=1/TF,nr=cine.on?.3:wk?.2:1,fr=200,d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const view=[R[0],U[0],-F[0],0,R[1],U[1],-F[1],0,R[2],U[2],-F[2],0,-d(R,E),-d(U,E),d(F,E),1];
 const P=[f/a,0,0,0,0,f,0,0,0,0,(fr+nr)/(nr-fr),-1,0,0,2*fr*nr/(nr-fr),0];
 for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=P[k*4+r]*view[c*4+k];VP[c*4+r]=s}}
function project(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return null;
 return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)/2*W_,(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)/2*H_]}
function ray(px,py){const a=W_/H_,x=(px/W_*2-1)*TF*a,y=(1-py/H_*2)*TF;return[0,1,2].map(i=>F[i]+R[i]*x+U[i]*y)}
function hitBox(d,b){let t0=0,t1=1e9;for(let i=0;i<3;i++){let a=(b[i]-E[i])/d[i],c=(b[i+3]-E[i])/d[i];if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return null}return t0}

/* ================= ВВОД ================= */
const ptr=new Map();let moved=0,pinch=0;
function inDown(id,x,y){ptr.set(id,[x,y]);if(ptr.size==1)moved=0;else moved=99;pinch=0}
function inMove(id,x,y){const o=ptr.get(id);if(!o)return;const dx=x-o[0],dy=y-o[1];ptr.set(id,[x,y]);moved+=Math.abs(dx)+Math.abs(dy);
 if(walk.on){if(ptr.size==1){walk.yaw-=dx*.006;walk.pitch=Math.max(-1.1,Math.min(1.2,walk.pitch+dy*.005))}return}
 if(ptr.size==1){const k=2*cam.dist*TF/H_,fy=k/Math.sin(cam.pitch);
  cam.x-=Math.cos(cam.yaw)*dx*k+Math.sin(cam.yaw)*dy*fy;cam.z-=-Math.sin(cam.yaw)*dx*k+Math.cos(cam.yaw)*dy*fy;
  cam.x=Math.max(-38,Math.min(26,cam.x));cam.z=Math.max(-28,Math.min(30,cam.z))}
 else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)cam.dist=Math.max(18,Math.min(115,cam.dist*pinch/d));pinch=d}}
function inUp(id,x,y,cancel){if(!ptr.delete(id))return;pinch=0;if(!cancel&&ptr.size==0&&moved<10)tap(x,y)}
function zoomBy(f){if(!walk.on)cam.dist=Math.max(18,Math.min(115,cam.dist*f))}
function rotCam(d){cam.tyaw+=d*Math.PI/4}
const joy={x:0,y:0},keys={};
function walkStep(dt){const kx=0,ky=0;
 const ix=joy.x||kx,iy=joy.y||ky,mag=Math.min(1,Math.hypot(ix,iy)),sp=4.6*dt;
 const fx=-Math.sin(walk.yaw),fz=-Math.cos(walk.yaw),rx=Math.cos(walk.yaw),rz=-Math.sin(walk.yaw);
 const mx=(fx*iy+rx*ix)*sp,mz=(fz*iy+rz*ix)*sp;
 if(mag>.05){if(!blocked(walk.x+mx,walk.z))walk.x+=mx;if(!blocked(walk.x,walk.z+mz))walk.z+=mz;walk.ph+=dt*9;walk.mv=mag}else walk.mv=0;
 walk.bob=Math.sin(walk.ph)*.05*walk.mv}
function toggleWalk(){walk.on=!walk.on;ui.walk=walk.on;close_();
 if(walk.on){walk.yaw=cam.yaw;walk.pitch=.12;toast('Левый палец — идти, правый — смотреть. 🚪 — выйти')}
 else{walk.bob=0;walk.mv=0;cam.x=Math.max(-38,Math.min(26,walk.x));cam.z=Math.max(-28,Math.min(30,walk.z));cam.yaw=cam.tyaw=walk.yaw}emit()}
function toggleMute(){muted=!muted;ui.muted=muted;emit()}
function targets(){const t=[];
 GARD.forEach((g,j)=>{if(j>=gardens())t.push({b:[g.x-11.35,0,g.z-9.35,g.x-2.15,1.9,g.z-.15],f:()=>open_('build')})});
 for(let i=0;i<S.plots.length;i++){const[x,z]=plotPos(i);t.push({b:[x-1.08,0,z-1.08,x+1.08,S.plots[i].c?1.5:.6,z+1.08],f:()=>tapPlot(i)})}
 t.push({b:[BANK[0]-2.5,0,BANK[1]-1.9,BANK[0]+2.5,6.3,BANK[1]+1.9],f:()=>open_('bank')});
 t.push({b:[BARN[0]-3,0,BARN[1]-2,BARN[0]+5.3,5,BARN[1]+2.2],f:()=>open_('barn')});
 for(const k in FPOS){const[x,z]=FPOS[k];t.push({b:[x-2.4,0,z-2,x+2.4,S.fa[k].own?5.2:1.9,z+2],f:()=>tapFact(k)})}
 for(const k in PENS){const p=PENS[k];t.push({b:[p.x-p.w/2,0,p.z-p.d/2,p.x+p.w/2,1.6,p.z+p.d/2],f:()=>tapPen(k)})}
 return t}
function tap(px,py){calcCam();const d=ray(px,py);let best=null,bt=1e9;
 if(S.rep){let br=null;for(const r of REPS){if(repP(r.id)>=r.need)continue;const h=hitBox(d,r.b);if(h!==null&&h<bt){bt=h;br=r}}
  if(br)doRep(br);else toast('🔨 Нажимай на сломанное: заборы и крыша амбара');return}
 for(const o of targets()){const h=hitBox(d,o.b);if(h!==null&&h<bt){bt=h;best=o}}
 if(best)best.f();else close_()}

/* ================= ДЕЙСТВИЯ ================= */
const plotPrice=()=>300+200*(S.plots.slice(0,16).filter(p=>p.open).length-6);
function harvest(i){const p=S.plots[i],c=p.c;if(!c||p.end>now())return false;
 if(now()>=p.rot){p.c=null;p.rot=0;toast('🥀 Урожай сгнил');beep(180,.3);return false}
 if(!give(c,CROPS[c].qty))return false;
 p.c=null;addXP(8);const[x,z]=plotPos(i);burst(x,1,z,{carrot:0xff7a1a,berry:0xe8203a}[c]||0xffd000);beep();return true}
function plant(i,k){const p=S.plots[i],c=CROPS[k];if(!p.open||p.c)return false;
 if(S.coins<c.cost){toast('Не хватает монет 💰');return false}
 S.coins-=c.cost;p.c=k;p.end=now()+c.t*1000;p.rot=p.end+c.rot*1000*(easy()?30:1);beep(400);return true}
function tapPlot(i){const p=S.plots[i];
 if(!p.open||!p.c||p.end>now())open_('plot',i);else{harvest(i);save();close_()}}
const SICK_MS=120000,healCost=k=>Math.round(ANIMALS[k].price*.15),limRnd=()=>6+(Math.random()*4|0);
function feed(k,a){const A=ANIMALS[k];if(a.busy||a.sick>0)return false;
 if(!has(A.feed)){toast('Нужен корм: '+fmt(A.feed));return false}
 take(A.feed);a.busy=true;a.end=now()+A.t*1000;return true}
function collect(k,a){if(a.sick>0||!a.busy||a.end>now())return false;
 if(!give(ANIMALS[k].out,1))return false;
 a.busy=false;addXP(12);const p=PENS[k];burst(p.x,1.5,p.z,0xffffff);beep(620);
 a.n=(a.n||0)+1;if(!a.lim)a.lim=limRnd();
 if(a.n>=a.lim&&easy()){a.n=0}else if(a.n>=a.lim){a.sick=SICK_MS;a.n=0;a.lim=limRnd();burst(p.x,2.5,p.z,0x7ccf3a);toast('🤒 Заболело животное: '+ANIMALS[k].one+'! Лечи срочно');beep(220,.4)}
 return true}
function tapPen(k){const s=S.an[k];
 if(s.own&&s.list.some(a=>a.busy&&a.end<=now())){s.list.forEach(a=>collect(k,a));save()}
 else open_('pen',k)}
function tapFact(k){const f=S.fa[k];
 if(f.own&&f.busy&&f.end<=now()){if(give(FACT[k].out,1)){f.busy=false;addXP(30);const[x,z]=FPOS[k];burst(x,5,z,0xffb300);beep(700);save()}}
 else open_('fact',k)}
function newOrder(){const pool=['wheat','egg','milk'];
 if(S.lv>=2)pool.push('corn');if(S.lv>=3)pool.push('carrot');if(S.lv>=4)pool.push('berry');if(S.an.sheep.own)pool.push('wool');
 for(const k in FACT)if(S.fa[k].own)pool.push(FACT[k].out);
 const need={},n=1+(Math.random()*2|0);
 for(let j=0;j<n;j++){const k=pool[Math.random()*pool.length|0];need[k]=1+(Math.random()*(ITEMS[k].p<30?6:3)|0)}
 const v=Object.entries(need).reduce((s,[k,q])=>s+price(k)*q,0);
 return{need,coins:Math.round(v*1.3),xp:20+Math.round(v/12)}}
while(S.orders.length<3)S.orders.push(newOrder());

/* ================= МЕНЮ ================= */
let cur=null;
function open_(v,a){if(S.rep&&v!='info'&&v!='save'){toast('🔨 Сначала почини ферму!');return}cur={v,a};render()}
function close_(){cur=null;ui.sheet=null;emit()}
const row=(ic,title,sub,btn='')=>`<div class="row"><div class="ic">${ic}</div><div class="tx"><b>${title}</b>${sub}</div>${btn}</div>`;
const B=(act,text,off,o)=>`<button class="btn${o?' o':''}" data-a="${act}" ${off?'disabled':''}>${text}</button>`;
const left=e=>Math.max(0,Math.ceil((e-now())/1000))+' сек';
function render(){if(!cur)return;let h='',T='';const{v,a}=cur;
 if(v=='plot'){const p=S.plots[a];
  if(!p.open){T='Новая грядка';h=row('🔒','Открыть грядку','Больше места для урожая',B('unlock',plotPrice()+' 💰',S.coins<plotPrice(),1))}
  else if(p.c){const c=CROPS[p.c];T=ITEMS[p.c].n;h=row(ITEMS[p.c].i,p.end>now()?'Растёт… '+left(p.end):'Готово!',`<div class="bar"><i style="width:${Math.min(100,100-(p.end-now())/c.t/10)}%"></i></div>`,p.end>now()?'':B('harvest','Собрать'))}
  else{T='Что посадить?';for(const k in CROPS){const c=CROPS[k],lk=S.lv<c.lv;
   h+=row(ITEMS[k].i,ITEMS[k].n,lk?'🔒 с уровня '+c.lv:`⏱ ${c.t} сек · урожай ×${c.qty}`,B('plant:'+k,c.cost+' 💰',lk||S.coins<c.cost))
   if(!lk)h+=`<div style="text-align:right;margin-top:6px">${B('plantall:'+k,'Засеять все пустые '+ITEMS[k].i,S.coins<c.cost,1)}</div>`}}}
 if(v=='garden'){T='🌾 Огород';const e=S.plots.filter(p=>p.open&&!p.c).length,r=S.plots.filter(p=>p.c&&p.end<=now()&&now()<p.rot).length,z=S.plots.filter(p=>p.c&&now()>=p.rot).length;
  h=row('🧺','Готово к сбору: '+r,'Грядок открыто: '+S.plots.filter(p=>p.open).length+'/'+S.plots.length+(z?' · 🥀 сгнило: '+z:''),B('harvestall',z?'Собрать / убрать':'Собрать все',!r&&!z));
  for(const k in CROPS){const c=CROPS[k],lk=S.lv<c.lv;h+=row(ITEMS[k].i,ITEMS[k].n,lk?'🔒 с уровня '+c.lv:`Пустых грядок: ${e} · ${c.cost} 💰 за грядку`,B('plantall:'+k,'Засеять',lk||!e||S.coins<c.cost,1))}}
 if(v=='barn'){T='🏚️ Амбар';const pc=S.cap*8;
  h=row('📦',`Занято ${used()} / ${S.cap}`,`<div class="bar"><i style="width:${used()/S.cap*100}%"></i></div>`,B('upbarn','+40<br>'+pc+' 💰',S.coins<pc,1));
  let any=false;for(const k in ITEMS){const q=S.inv[k]||0;if(!q)continue;any=true;
   h+=row(ITEMS[k].i,ITEMS[k].n+' × '+q,'Цена: '+price(k)+' 💰',B('sell:'+k+':1','Продать 1')+B('sell:'+k+':'+q,'Все',0,1))}
  if(!any)h+='<div class="note">Пока пусто. Собери урожай!</div>'}
 if(v=='animals'||v=='pen'){T='🐄 Животные';
  for(const k in ANIMALS){if(v=='pen'&&k!=a)continue;const A=ANIMALS[k],s=S.an[k];if(v=='pen')T=A.i+' '+A.n;
   if(!s.own){h+=row(A.i,A.n,S.lv<A.lv?'🔒 с уровня '+A.lv:'Построить загон + 1 животное',B('pen:'+k,A.pen+' 💰',S.lv<A.lv||S.coins<A.pen,1));continue}
   const price=A.price*s.list.length||A.price;
   h+=row(A.i,`${A.n}: ${s.list.length}/${A.max}`,`Корм ${fmt(A.feed)} → ${ITEMS[A.out].i} за ${A.t} сек`,s.list.length<A.max?B('buy:'+k,'+1<br>'+price+' 💰',S.coins<price,1):'');
   s.list.forEach((x,j)=>{const rd=x.busy&&x.end<=now();
    if(x.sick>0){h+=row('🤒',A.one+' '+(j+1),'Больна! Осталось '+Math.ceil(x.sick/1000)+' сек',B('heal:'+k+':'+j,'Лечить<br>💊 '+healCost(k)+' 💰',S.coins<healCost(k)));return}
    h+=row(A.i,A.one+' '+(j+1),!x.busy?'Голодная 😋':rd?'Готово: '+ITEMS[A.out].i:'Работает… '+left(x.end),
     !x.busy?B('feed:'+k+':'+j,'Кормить<br>'+fmt(A.feed),!has(A.feed)):rd?B('collect:'+k+':'+j,'Забрать'):'')});
   if(s.list.length>1)h+=`<div style="text-align:right;margin-top:6px">${B('feedall:'+k,'Кормить всех')}</div>`}}
 if(v=='build'||v=='fact'){T='🏗️ Стройки';
  if(v=='build')GARD.forEach((g,j)=>{if(!j)return;const own=j<gardens(),prev=j>gardens();
   h+=row('🌱','Огород '+(j+1),own?'✅ Построено':(S.lv<g.lv?'🔒 с уровня '+g.lv+'<br>':'')+(prev?'Сначала построй огород '+j:'+16 грядок'),own?'':B('garden:'+j,g.price+' 💰',prev||S.lv<g.lv||S.coins<g.price,1))});
  for(const k in FACT){if(v=='fact'&&k!=a)continue;const D=FACT[k],f=S.fa[k];if(v=='fact')T=D.i+' '+D.n;
   const info=`${fmt(D.need)} → ${ITEMS[D.out].i} за ${D.t} сек`;
   if(!f.own)h+=row(D.i,D.n,(S.lv<D.lv?'🔒 с уровня '+D.lv+'<br>':'')+info,B('build:'+k,D.price+' 💰',S.lv<D.lv||S.coins<D.price,1));
   else if(!f.busy)h+=row(D.i,D.n,info,B('make:'+k,'Готовить',!has(D.need)));
   else if(f.end>now())h+=row(D.i,D.n,'Готовится… '+left(f.end)+`<div class="bar"><i style="width:${100-(f.end-now())/D.t/10}%"></i></div>`);
   else h+=row(D.i,D.n,'Готово!',B('take:'+k,'Забрать '+ITEMS[D.out].i))}}
 if(v=='orders'){T='📋 Заказы';
  S.orders.forEach((o,j)=>{h+=row('🚚',fmt(o.need),`Награда: ${o.coins} 💰 · ${o.xp} опыта<br>У тебя: ${Object.keys(o.need).map(k=>ITEMS[k].i+(S.inv[k]||0)).join(' ')}`,B('order:'+j,'Отдать',!has(o.need))+B('skip:'+j,'✕',0,1))});
  h+='<div class="note">Заказы платят больше, чем продажа из амбара</div>'}
 if(v=='info'){T='ℹ️ Справка';h=row('🎬','Как мы сюда попали','Посмотреть стартовый фильм заново',B('film','Смотреть'))+row('📘','Инструкция','Как играть',B('help','Открыть'))}
 if(v=='util'){T=tr('🧾 Коммуналка');h=tr(utilHTML())}
 if(v=='bank'){T=tr('🏦 Банк');h=tr(bankHTML())}
 if(v=='save'){T=tr('💾 Сохранение');h=tr(saveHTML())}
 T=tr(T);h=tr(h);if(!ui.sheet||ui.sheet.html!==h||ui.sheet.title!==T||ui.sheet.v!==v){ui.sheet={title:T,html:h,v};emit()}}
/* ---------- экспорт / импорт ---------- */
const enc=()=>'FERMA1:'+btoa(JSON.stringify(S));
function parseSave(txt){try{txt=txt.replace(/\s/g,'');if(!txt.startsWith('FERMA1:'))return null;
 const d=JSON.parse(atob(txt.slice(7))),r=fresh(),N=(v,def=0)=>Number.isFinite(v)&&v>=0?v:def;
 if(!Array.isArray(d.plots)||![16,32,48].includes(d.plots.length))return null;
 r.coins=Math.floor(N(d.coins));r.xp=Math.floor(N(d.xp));r.lv=Math.min(999,Math.max(1,Math.floor(N(d.lv,1))));r.cap=Math.floor(N(d.cap,80));
 r.inv={};for(const k in ITEMS)r.inv[k]=Math.floor(N(d.inv&&d.inv[k]));
 r.plots=d.plots.map(p=>({open:!!p.open,c:Object.hasOwn(CROPS,p.c)?p.c:null,end:N(p.end),rot:N(p.rot)}));
 for(const k in ANIMALS){const q=d.an&&d.an[k];if(q)r.an[k]={own:!!q.own,list:(q.list||[]).slice(0,ANIMALS[k].max).map(x=>({end:N(x.end),busy:!!x.busy,sick:N(x.sick),n:N(x.n)}))};
  if(r.an[k].own&&!r.an[k].list.length)r.an[k].list.push({end:0,busy:false})}
 for(const k in FACT){const q=d.fa&&d.fa[k];if(q)r.fa[k]={own:!!q.own,end:N(q.end),busy:!!q.busy}}
 r.orders=(Array.isArray(d.orders)?d.orders:[]).slice(0,3).map(o=>{const need={};for(const k in ITEMS)if(o.need&&N(o.need[k]))need[k]=Math.floor(o.need[k]);return{need,coins:Math.floor(N(o.coins)),xp:Math.floor(N(o.xp))}}).filter(o=>Object.keys(o.need).length);
 r.rep=null;if(d.rep&&typeof d.rep=='object'){r.rep={};for(const q of REPS)r.rep[q.id]=Math.min(q.need,Math.floor(N(d.rep[q.id])))}
 r.t0=N(d.t0,now());r.seen=N(d.seen,now());r.evt=N(d.evt,300000);r.warn=Math.min(2,Math.floor(N(d.warn)));
 r.sms=(Array.isArray(d.sms)?d.sms:[]).slice(0,6).filter(m=>SMS_INFO[m.type]&&N(m.amt)).map(m=>({id:String(m.id||Math.random().toString(36).slice(2,8)).slice(0,8),type:m.type,amt:Math.floor(N(m.amt)),left:Math.min(SMS_MS,N(m.left,SMS_MS))}));r.plots.forEach(p=>{if(p.c&&!p.rot)p.rot=p.end+CROPS[p.c].rot*1000});r.bill=Math.floor(N(d.bill));const L_=d.loan;if(L_&&N(L_.total)&&N(L_.days)>=5){r.loan={amt:N(L_.amt),total:Math.floor(N(L_.total)),days:Math.min(20,Math.floor(L_.days)),start:N(L_.start,now()),k:Math.min(20,Math.floor(N(L_.k))),paid:Math.floor(N(L_.paid)),due:Math.floor(N(L_.due))}}
 return r}catch(e){return null}}
let armed='';
function doImport(){const d=parseSave(ui.imp||'');
 if(!d){toast('Код неверный');return}
 if(armed!=ui.imp){armed=ui.imp;toast('Текущий прогресс заменится. Нажми ещё раз');return}
 armed='';S=d;while(S.orders.length<3)S.orders.push(newOrder());
 for(const k in mobs)mobs[k].length=0;syncMobs();dirty=true;save();hud();close_();toast('Прогресс загружен ✅')}
function openSave(){open_('save')}
function saveHTML(){return '<div class="ioh">📤 Экспорт</div><ta id="exp" ro="1" val="'+enc()+'"/><div class="iob">'+B('copy','Копировать')+B('dl','Поделиться')+
 '</div><div class="ioh">📥 Импорт</div><ta id="imp" ph="FERMA1:..."/><div class="iob">'+B('pick','Вставить',0,1)+B('load','Загрузить')+'</div><div class="ioh">⚠️ Опасная зона</div><div class="iob"><button class="btn red" data-a="reset">🗑️ Сбросить данные</button></div>'}
function copySave(){host.copy&&host.copy(enc());toast('Код скопирован ✅')}
function dlSave(){host.share&&host.share(enc())}
/* ---------- день/ночь ---------- */
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function darkness(){const q=((now()-S.t0)%CYCLE+CYCLE)%CYCLE,F=20e3,sm=x=>x*x*(3-2*x);
 if(q<DAY-F)return 0;if(q<DAY)return sm((q-DAY+F)/F);if(q<CYCLE-F)return 1;return 1-sm((q-CYCLE+F)/F)}
/* ---------- коммуналка, банкротство, сброс ---------- */
function bills(){const p=S.plots.filter(p=>p.open).length,a=Object.values(S.an).reduce((s,x)=>s+(x.own?x.list.length:0),0),f=Object.values(S.fa).filter(x=>x.own).length;
 const ez=easy()?.25:1,r=v=>Math.round(v*ez),l=[['🏠','Дом и свет',r(80)],['💧','Вода для грядок: '+p,r(p*12)],['🐄','Уход за животными: '+a,r(a*25)],['⚡','Электричество цехов: '+f,r(f*100)]];
 return{l,sum:l.reduce((s,x)=>s+x[2],0)}}
function utilHTML(){const b=bills(),q=CYCLE-(Math.max(0,now()-S.t0)%CYCLE);
 let h=row('⚠️','Предупреждения: '+S.warn+'/2','Третий раз — банкрот. За каждое предупреждение забирают животное.')+row('⏱','Следующее списание: '+b.sum+' 💰','через '+mmss(Math.ceil(q/1000)));
 if(S.coins<b.sum)h+=row('⚠️','Денег не хватает!','Заработай до СМС, иначе придут коллекторы');
 for(const[i,n,v]of b.l)h+=row(i,n,v+' 💰 в день');
 return h+'<div class="note">В конце дня приходит СМС: подтверди оплату вовремя, иначе придут коллекторы. Пока игра закрыта, дни не идут.</div>'}
let ask=null;
function modal(ic,t,p,yes,fn,no){ask=fn;ui.modal={ic,t:tr(t),p:tr(p),yes:tr(yes),no:no?tr(no):''};emit()}
function modalYes(){ui.modal=null;const f=ask;ask=null;emit();if(f)f()}
function modalNo(){ui.modal=null;ask=null;emit()}
function resetGame(){S=fresh();thugs.on=false;smsKey='';while(S.orders.length<3)S.orders.push(newOrder());
 for(const k in mobs)mobs[k].length=0;syncMobs();parts.length=0;loanAmt=1000;loanDays=10;armed='';dirty=true;save();close_();hud();setTimeout(repIntro,500)}
function sickTick(dt){for(const k in S.an){const L=S.an[k].list;for(let j=L.length-1;j>=0;j--){const a=L[j];if(a.sick>0){a.sick-=dt;
 if(a.sick<=0){L.splice(j,1);syncMobs();const p=PENS[k];burst(p.x,1.5,p.z,0x555555);toast('☠️ Умерло животное: '+ANIMALS[k].one);beep(140,.6);save()}}}}}
const pick=a=>a[Math.random()*a.length|0],fa_=()=>Object.keys(FACT).filter(k=>S.fa[k].own);
const EVENTS=[
 {w:2,ok:()=>S.plots.some(p=>p.c),run(){const ps=S.plots.filter(p=>p.c).sort(()=>Math.random()-.5),n=Math.max(1,Math.round(ps.length*.35));ps.slice(0,n).forEach(p=>{p.c=null;p.rot=0});return['🌪️','Буря!','Ураган разрушил посевы.\nПогибло грядок: '+n]}},
 {w:2,ok:()=>S.an.chicken.own&&S.an.chicken.list.length>0,run(){const L=S.an.chicken.list;L.splice(Math.random()*L.length|0,1);syncMobs();return['🦊','Лиса!','Лиса забралась в курятник и утащила курицу.']}},
 {w:2,ok:()=>fa_().length>0,run(){const k=pick(fa_()),f=S.fa[k],fee=Math.min(S.coins,Math.round(FACT[k].price*.12));f.busy=false;f.end=0;S.coins-=fee;return['🔥','Пожар!','Загорелся цех: '+FACT[k].n+'.\nПартия потеряна. Ремонт: '+fee+' 💰']}},
 {w:3,ok:()=>['wheat','corn','carrot','berry'].reduce((s,k)=>s+(S.inv[k]||0),0)>=2,run(){let n=0;for(const k of['wheat','corn','carrot','berry']){const l=Math.floor((S.inv[k]||0)/2);if(l){S.inv[k]-=l;n+=l}}return['🐀','Грызуны!','Крысы испортили запасы в амбаре.\nПотеряно: '+n]}},
 {w:3,ok:()=>S.coins>100,run(){const fee=Math.min(S.coins,Math.max(50,Math.round(S.coins*.08)));S.coins-=fee;return['🧾','Налоговая проверка!','Налоговая проверка нашла нарушения.\nШтраф: '+fee+' 💰']}},
 {w:3,ok:()=>S.plots.some(p=>p.c),run(){S.plots.forEach(p=>{if(p.c){p.end+=25000;p.rot+=25000}});return['☀️','Засуха!','Грядки пересохли. Всё растёт медленнее.\nВсе посевы задержались.']}},
 {w:2,ok:()=>Object.values(S.an).some(x=>x.list.some(a=>!(a.sick>0))),run(){const c=[];for(const k in S.an)S.an[k].list.forEach(a=>{if(!(a.sick>0))c.push([k,a])});const[k,a]=pick(c);a.sick=SICK_MS;return['🦠','Эпидемия!','В загоне вспыхнула болезнь.\nЗаболело: '+ANIMALS[k].one+'. Срочно лечи!']}}];
function eventTick(dt){if(S.lv<4)return;S.evt-=dt;if(S.evt>0)return;
 if(ui.modal||thugs.on){S.evt=8000;return}
 S.evt=300000+Math.random()*200000;const ok=EVENTS.filter(e=>e.ok());if(!ok.length)return;
 let r=Math.random()*ok.reduce((s,e)=>s+e.w,0),e=ok[0];for(const x of ok){if((r-=x.w)<0){e=x;break}}
 const m=e.run();save();hud();modal(m[0],m[1],m[2],'Понятно',null);beep(200,.5)}
const SMS_MS=CYCLE,thugs={on:false,t:0,x0:0,z0:0};
const SMS_INFO={util:['🏠','Коммунальные услуги','Списание за день'],loan:['🏦','Банк','Платёж по кредиту']};
function addSMS(type,amt){S.sms.push({id:Math.random().toString(36).slice(2,8),type,amt,left:SMS_MS});beep(900,.15);toast('💬 Новое СМС')}
function confirmSMS(id){const m=S.sms.find(x=>x.id==id);if(!m)return;
 if(S.coins<m.amt){toast('Не хватает монет 💰');return}
 S.coins-=m.amt;S.sms=S.sms.filter(x=>x!=m);toast('✅ Оплачено: '+m.amt+' 💰');
 if(m.type=='loan'&&S.loan){S.loan.paid+=m.amt;if(S.loan.paid>=S.loan.total){S.loan=null;S.sms=S.sms.filter(x=>x.type!='loan');toast('🏦 Кредит полностью погашен!')}}
 beep(760);save();hud();render();smsRender()}
function bankrupt(why){busted=true;S.dead=why;close_();save();hud();beep(160,.6);
 modal('💸','Банкрот!',why+'\nФерму забрали за долги.\nТы продержался дней: '+(Math.floor(Math.max(0,now()-S.t0)/CYCLE)+1)+'\nУровень: '+S.lv,'Начать заново',()=>{busted=false;resetGame()})}
function declineSMS(id){const m=S.sms.find(x=>x.id==id);if(m&&!ui.modal&&!thugs.on)visit(m)}
function visit(m){S.sms=S.sms.filter(x=>x!=m);if(m.type=='loan'&&S.loan)S.loan.due+=m.amt;
 S.warn++;S.sms.forEach(x=>x.left=Math.max(x.left,30000));
 let best=null,bp=-1;for(const k in S.an)S.an[k].list.forEach((a,j)=>{const v=ANIMALS[k].price+Math.random();if(v>bp){bp=v;best=[k,j]}});
 if(!best){bankrupt('Не оплачено, а забрать у тебя нечего.');return}
 if(S.warn>=3){bankrupt('Третье предупреждение.');return}
 const[k,j]=best,p=PENS[k],mb=mobs[k][j]||{x:p.x,z:p.z,r:0};
 const text='Не оплачено: '+(m.type=='loan'?'Платёж по кредиту':'Коммуналка')+' ('+m.amt+' 💰).\nДвое в костюмах забрали животное: '+ANIMALS[k].one+'.\nПредупреждение: '+S.warn+'/2'+(S.warn==2?'\nСледующий раз — банкрот!':'');
 mobs[k].splice(j,1);S.an[k].list.splice(j,1);syncMobs();save();hud();beep(150,.5);close_();
 startThugs(k,p,{x:mb.x,z:mb.z,r:mb.r},text)}
function startThugs(k,p,mb,text){if(walk.on)toggleWalk();
 const gz=p.z+p.d/2,pts=[[1.5,28],[1.5,gz+1.3],[p.x,gz+1.3],[p.x,gz-.6],[mb.x,Math.min(mb.z+.9,gz-.6)]],seg=[];let L=0;
 for(let i=1;i<pts.length;i++){const dx=pts[i][0]-pts[i-1][0],dz=pts[i][1]-pts[i-1][1],l=Math.hypot(dx,dz);if(l<.01)continue;seg.push({i:i-1,l,dx:dx/l,dz:dz/l,s:L});L+=l}
 Object.assign(thugs,{on:true,t:0,pts,seg,L,k,text,ghost:{x:mb.x,z:mb.z,r:mb.r,bob:0,ph:0,mv:0,sick:false}})}
function thugPos(d){d=Math.max(0,Math.min(thugs.L,d));let s=thugs.seg[thugs.seg.length-1];for(const q of thugs.seg){if(d<=q.s+q.l){s=q;break}}
 const f=d-s.s,P=thugs.pts[s.i];return{x:P[0]+s.dx*f,z:P[1]+s.dz*f,dx:s.dx,dz:s.dz}}
function drawThugs(dt){const T_=thugs,sp=5,tg=T_.L/sp,pause=1.6;T_.t+=dt;const t=T_.t;
 if(t>tg*2+pause){T_.on=false;modal('🕴️🕴️','Коллекторы!',T_.text,'Понятно',null);return}
 let d,dir=1,mv=1,carry=false;
 if(t<tg)d=t*sp;else if(t<tg+pause){d=T_.L;mv=0;carry=t>tg+pause*.5}else{d=T_.L-(t-tg-pause)*sp;dir=-1;carry=true}
 const q=thugPos(d),fx=q.dx*dir,fz=q.dz*dir,r=Math.atan2(fx,fz),px=-fz*.55,pz=fx*.55,sw=Math.sin(t*10)*.25*mv;
 for(const sg of[-1,1])at(q.x+px*sg,q.z+pz*sg,r,()=>suit(sw*sg));
 const g=T_.ghost;
 if(!carry){if(t<tg+pause)at(g.x,g.z,g.r,()=>animal(T_.k,g))}
 else{g.ph=t*10;g.mv=1;at(q.x,q.z,r,()=>animal(T_.k,g),.35,.62)}
 cam.x=Math.max(-38,Math.min(26,cam.x+(q.x-cam.x)*Math.min(1,dt*2.5)));cam.z=Math.max(-28,Math.min(30,cam.z+(q.z-cam.z)*Math.min(1,dt*2.5)));cam.dist+=(38-cam.dist)*Math.min(1,dt*2)}
function smsTick(dt){S.sms.forEach(m=>m.left-=dt);const m=S.sms.find(x=>x.left<=0);if(m&&!ui.modal&&!thugs.on)visit(m)}
let smsKey='';
function smsRender(){const key=S.sms.map(m=>m.id).join()+lang;
 if(key!=smsKey){smsKey=key;ui.sms=S.sms.slice(0,3).map(m=>{const[i,who,w]=SMS_INFO[m.type];return{id:m.id,title:i+' '+tr(who),body:tr(w)+': ',amt:m.amt}});ui.smsMore=Math.max(0,S.sms.length-3);emit()}}
let busted=false,lastSave=0;
function gameTick(){const n=now(),gap=n-S.seen;
 if(S.rep){S.t0+=gap;if(S.loan)S.loan.start+=gap;S.seen=n;return}
 if(gap>2000){S.t0+=gap;if(S.loan)S.loan.start+=gap;S.plots.forEach(p=>{if(p.c&&p.rot)p.rot+=Math.max(0,n-Math.max(S.seen,p.end))})} // игра была закрыта: время на паузе
 S.seen=n;if(n-lastSave>5000){lastSave=n;save()}
 if(!busted&&!S.dead&&S.coins<0)S.dead='Баланс ушёл в минус: '+S.coins+' 💰';
 if(S.dead){if(!busted)bankrupt(S.dead);return}
 if(!busted){const dts=Math.min(gap,250);sickTick(dts);eventTick(dts);smsTick(dts)}
 const d=Math.floor(Math.max(0,n-S.t0)/CYCLE);
 if(d>S.bill){S.bill++;addSMS('util',bills().sum);save()}
 loanTick()}
/* ---------- банк ---------- */
const RATE=.2;
let loanAmt=1000,loanDays=10;
const maxLoan=()=>S.lv*1000;
const planned=(l,k)=>Math.floor(l.total*k/l.days); // сколько должно быть списано за k дней
function loanTick(){const l=S.loan;if(!l)return;
 const dn=Math.floor(Math.max(0,now()-l.start)/CYCLE);
 while(l.k<dn){l.k++;if(l.k<=l.days)l.due+=planned(l,l.k)-planned(l,l.k-1);
  if(l.due>0&&!S.sms.some(m=>m.type=='loan')){addSMS('loan',l.due);l.due=0}}}
function bankHTML(){const l=S.loan;
 if(!l){loanAmt=Math.min(loanAmt,maxLoan());const t=Math.round(loanAmt*(1+RATE));
  return `<range id="A" label="Сумма" text="${loanAmt} 💰" val="${loanAmt}" min="500" max="${maxLoan()}" step="100"/><range id="D" label="Срок" text="дней: ${loanDays}" val="${loanDays}" min="5" max="20" step="1"/>`+
  row('🧾','Вернуть: '+t+' 💰','Проценты: '+(t-loanAmt)+' 💰<br>Списание в день: ~'+Math.round(t/loanDays)+' 💰')+
  `<div class="iob">${B('borrow','Взять кредит')}</div>
  <div class="note">Ставка 20%. Лимит растёт с уровнем. Один день = день + ночь (5 минут). Платёж приходит в СМС: подтверди его вовремя, иначе придут коллекторы.</div>`}
 const rest=l.total-l.paid;
 let h=row('🏦','Активный кредит',`Взято: ${l.amt} 💰<br>Всего вернуть: ${l.total} 💰<br>Выплачено: ${l.paid} 💰<br>Осталось: ${rest} 💰<div class="bar"><i style="width:${l.paid/l.total*100}%"></i></div>`);
 h+=row('📅',`Прошло дней: ${l.k} / ${l.days}`,l.k<l.days?`Следующее списание: ${planned(l,l.k+1)-planned(l,l.k)} 💰<br>через ${mmss(Math.max(0,Math.ceil((l.start+(l.k+1)*CYCLE-now())/1000)))}`:'Срок закончился');
 if(l.due>0)h+=row('⚠️','Просрочено: '+l.due+' 💰','Добавится к следующему платежу');
 return h+`<div class="iob">${B('repay','Погасить сейчас: '+rest+' 💰',S.coins<rest,1)}</div>`}
function setLoan(w,v){if(w=='A')loanAmt=Math.min(v,maxLoan());else loanDays=v;render()}
function act(s){const[c,x,y]=s.split(':');
 switch(c){
  case'borrow':if(!S.loan){const a=Math.min(loanAmt,maxLoan());S.loan={amt:a,total:Math.round(a*(1+RATE)),days:loanDays,start:now(),k:0,paid:0,due:0};S.coins+=a;toast('🏦 Кредит получен: +'+a+' 💰');beep(800,.25)}break;
  case'repay':{const l=S.loan;if(l&&S.coins>=l.total-l.paid){S.coins-=l.total-l.paid;S.loan=null;S.sms=S.sms.filter(m=>m.type!='loan');toast('🏦 Кредит полностью погашен!');beep(900,.25)}break}
  case'reset':modal('🗑️','Сбросить данные?','Весь прогресс удалится: монеты, уровень, постройки, животные. Вернуть будет нельзя.','Сбросить',()=>{resetGame();toast('Данные сброшены')},'Отмена');return;
  case'film':close_();playFilm(false);return;
  case'help':close_();openHelp();return;
  case'copy':copySave();return;
  case'dl':dlSave();return;
  case'pick':if(host.paste)host.paste().then(t=>{ui.imp=String(t||'');render();emit()});return;
  case'load':doImport();return;
  case'unlock':{const p=plotPrice();if(S.coins>=p){S.coins-=p;S.plots[cur.a].open=true;dirty=true;beep(700)}break}
  case'plant':if(plant(cur.a,x))close_();break;
  case'plantall':{let n=0;S.plots.forEach((p,i)=>{if(p.open&&!p.c&&S.coins>=CROPS[x].cost&&plant(i,x))n++});if(n)close_();break}
  case'harvest':harvest(cur.a);close_();break;
  case'harvestall':S.plots.forEach((p,i)=>harvest(i));break;
  case'sell':{const q=Math.min(+y,S.inv[x]||0);S.inv[x]-=q;S.coins+=q*price(x);beep(760);break}
  case'upbarn':{const p=S.cap*8;if(S.coins>=p){S.coins-=p;S.cap+=40;beep(700)}break}
  case'pen':{const A=ANIMALS[x];if(S.coins>=A.pen&&S.lv>=A.lv){S.coins-=A.pen;S.an[x]={own:true,list:[{end:0,busy:false}]};dirty=true;syncMobs();beep(700)}break}
  case'buy':{const A=ANIMALS[x],l=S.an[x].list,p=A.price*l.length||A.price;if(S.coins>=p&&l.length<A.max){S.coins-=p;l.push({end:0,busy:false});syncMobs();beep(700)}break}
  case'feed':if(feed(x,S.an[x].list[+y]))beep(450);break;
  case'feedall':S.an[x].list.forEach(a=>{if(!a.busy&&has(ANIMALS[x].feed))feed(x,a)});if(S.an[x].list.some(a=>!a.busy&&!(a.sick>0)))toast('Не на всех хватило корма');break;
  case'heal':{const a=S.an[x].list[+y];if(a&&a.sick>0&&S.coins>=healCost(x)){S.coins-=healCost(x);a.sick=0;toast('💊 Вылечено');beep(700)}break}
  case'collect':collect(x,S.an[x].list[+y]);break;
  case'build':{const D=FACT[x];if(S.coins>=D.price&&S.lv>=D.lv){S.coins-=D.price;S.fa[x].own=true;dirty=true;addXP(60);const[a,b]=FPOS[x];burst(a,3,b,0xffb300);toast('Построено: '+D.n+' '+D.i);beep(800,.25)}break}
  case'garden':{const j=+x,g=GARD[j];if(j==gardens()&&S.coins>=g.price&&S.lv>=g.lv){S.coins-=g.price;for(let q=0;q<16;q++)S.plots.push({open:true,c:null,end:0});dirty=true;addXP(100);burst(g.x-6.75,2,g.z-4.75,0x5bbf3a);toast('Построено: Огород '+(j+1));beep(800,.25)}break}
  case'make':{const D=FACT[x],f=S.fa[x];if(!f.busy&&has(D.need)){take(D.need);f.busy=true;f.end=now()+D.t*1000;beep(450)}break}
  case'take':tapFact(x);break;
  case'order':{const o=S.orders[+x];if(has(o.need)){take(o.need);S.coins+=o.coins;addXP(o.xp);S.orders[+x]=newOrder();toast('Заказ выполнен! +'+o.coins+' 💰');beep(900,.25)}break}
  case'skip':S.orders[+x]=newOrder();break;
 }save();render();hud()}

/* ================= HUD и метки ================= */
function hud(){const q=((now()-S.t0)%CYCLE+CYCLE)%CYCLE,d=q<DAY,r=Math.ceil(((d?DAY:CYCLE)-q)/1000);
 ui.hud={clock:(d?'☀️':'🌙')+' '+tr('День')+' '+(Math.floor(Math.max(0,now()-S.t0)/CYCLE)+1)+' · '+mmss(r)+(S.warn?' · ⚠️'+S.warn+'/2':''),lvl:tr('⭐ Ур. ')+S.lv,xp:S.xp/(S.lv*60),
  rep:S.rep?tr('🔨 Ремонт фермы: ')+repDone()+'/'+REPS.length:'',coins:'💰 '+S.coins,cap:'📦 '+used()+'/'+S.cap};const hk=JSON.stringify(ui.hud);if(hk!==hudKey){hudKey=hk;emit()}}
let hudKey='';
const lbs={};const getLabels=()=>lbs;
function label(id,x,y,z,txt,ready){txt=tr(txt);const p=txt&&project(x,y,z);if(!p){delete lbs[id];return}lbs[id]={x:p[0],y:p[1],t:txt,r:!!ready}}
function labels(){const n=now();
 REPS.forEach(r=>{label('r_'+r.id,r.x,r.y,r.z,S.rep&&repP(r.id)<r.need?'🔨 '+repP(r.id)+'/'+r.need:null)});
 S.plots.forEach((p,i)=>{const[x,z]=plotPos(i);if(!p.c)return label('p'+i,0,0,0,null);const r=p.end<=n,bad=n>=p.rot;label('p'+i,x,1.9,z,bad?'🥀':r?ITEMS[p.c].i+' '+Math.ceil((p.rot-n)/1000)+'с':Math.ceil((p.end-n)/1000)+'с',r&&!bad)});
 GARD.forEach((g,j)=>{label('g'+j,g.x-6.75,2.3,g.z-4.75,j<gardens()?null:'🏗️ Огород '+(j+1))});
 for(const k in PENS){const p=PENS[k],s=S.an[k];let t=null,r=false;
  if(!s.own)t='🔒 '+ANIMALS[k].n;else{const ok=s.list.filter(a=>!(a.sick>0)),sk=s.list.filter(a=>a.sick>0),d=ok.filter(a=>a.busy&&a.end<=n).length,h=ok.filter(a=>!a.busy).length,w=ok.filter(a=>a.busy&&a.end>n);
   if(sk.length)t='🤒 больны: '+sk.length+' · '+Math.ceil(Math.min(...sk.map(a=>a.sick))/1000)+'с';
   else if(!s.list.length)t='💀 Загон пуст';
   else if(d){t=ITEMS[ANIMALS[k].out].i;r=true}else if(h)t=ANIMALS[k].i+' голодны: '+h;else t=Math.ceil((Math.min(...w.map(a=>a.end))-n)/1000)+'с'}
  label('a'+k,p.x,2.8,p.z,t,r)}
 for(const k in FACT){const[x,z]=FPOS[k],f=S.fa[k];let t,r=false;
  if(!f.own)t='🏗️ '+FACT[k].n;else if(!f.busy)t=FACT[k].i+' свободно';else if(f.end<=n){t=FACT[k].i;r=true}else t=Math.ceil((f.end-n)/1000)+'с';
  label('f'+k,x,f.own?6.2:2.3,z,t,r)}}

/* ================= ЦИКЛ ================= */
function toggleLang(){lang=lang=='ru'?'qq':'ru';store.set(KEY+'_lang',lang);smsKey='';hud();render();refreshOvl();toast(lang=='ru'?'Русский язык':'Qaraqalpaq tili');emit()}
const getLang=()=>lang;
function nav(v){if(cur&&cur.v==v)close_();else open_(v)}
function setImp(t){ui.imp=t;emit()}
/* ================= ЗАСТАВКА, ФИЛЬМ, ИНСТРУКЦИЯ ================= */
let ovl=0;const INTRO_KEY=KEY+'_intro';
const introSeen=()=>store.get(INTRO_KEY)=='1';
function showSplash(cb){ovl++;ui.splash={cb};emit()}
function endSplash(){const sp=ui.splash;if(!sp)return;ui.splash=null;ovl--;emit();sp.cb&&sp.cb()}
/* ---------- 3D-кино ---------- */
const rnd=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)};
let G=[],DG=[];
const gw=(x,y,z,w,h,d,c)=>G.push([x,y,z,w,h,d,c]),dg=(x,y,z,w,h,d,c)=>DG.push([x,y,z,w,h,d,c]);
const sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},lp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
function upload(buf,arr){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return arr.length/6}
function drawBuf(buf,n){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(aP,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(aC,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,n)}
function drawDyn(arr){gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);gl.bufferData(gl.ARRAY_BUFFER,f32(arr),gl.DYNAMIC_DRAW);gl.vertexAttribPointer(aP,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(aC,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,arr.length/6)}
function cineBuildAlt(fn){V=[];O=[0,0,0,0,1];G=[];fn();cine.altN=upload(cine.altBuf,V);G=[];V=[]}
function cineBuild(fn){V=[];O=[0,0,0,0,1];G=[];fn();cine.mainN=upload(cine.mainBuf,V);V=[];for(const g of G)box(...g);cine.glowN=upload(cine.glowBuf,V);G=[];V=[]}
function pcine(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return null;return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)/2*W_,(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)/2*H_*.7]}
function cineStep(dt){cine.t+=dt;const sc=cine.sc,t=cine.t;
 (sc.fx||[]).forEach((f,k)=>{if(!cine.fired[k]&&t>=f.t){cine.fired[k]=1;cine.fx.push({f,text:tr(f.text||''),x:-999,y:-999})}});
 cine.fx=cine.fx.filter(q=>!(q.f.until&&t>=q.f.until));
 cine.cam=sc.cam(t);if(sc.step)sc.step(t,dt)}
function cineDraw(){const sc=cine.sc;V=[];O=[0,0,0,0,1];DG=[];sc.actors(cine.t);calcCam();const dyn=V;
 gl.clearColor(sc.sky[0],sc.sky[1],sc.sky[2],1);gl.uniform3f(uT,sc.tint[0],sc.tint[1],sc.tint[2]);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(uM,false,VP);
 drawBuf(cine.mainBuf,cine.mainN);drawDyn(dyn);
 gl.uniform3f(uT,1,1,1);drawBuf(cine.glowBuf,cine.glowN);V=[];for(const g of DG)box(...g);if(V.length)drawDyn(V);V=[];
 const ph=sc.photo&&sc.photo(cine.t);cine.frame=null;
 if(ph&&ph.dy<2.15){const d=2.1,sw=Math.sin(cine.t*4)*.012,C=[0,1,2].map(i=>E[i]+F[i]*d-U[i]*ph.dy+R[i]*sw),hw=ph.hw||.75,hh=ph.hh||.95,
  pts=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>pcine(...[0,1,2].map(i=>C[i]+R[i]*a*hw+U[i]*b*hh))).filter(Boolean);
  if(pts.length==4){const x0=Math.min(...pts.map(q=>q[0])),x1=Math.max(...pts.map(q=>q[0])),y0=Math.min(...pts.map(q=>q[1])),y1=Math.max(...pts.map(q=>q[1])),vh=H_*.7,
   sx=cv.width/W_,sy=Math.round(cv.height*.7)/vh,ox=Math.max(0,x0),oy=Math.max(0,y0),ex=Math.min(W_,x1),ey=Math.min(vh,y1);
   if(ex>ox&&ey>oy){gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.floor(ox*sx),Math.round(cv.height*.3)+Math.floor((vh-ey)*sy),Math.ceil((ex-ox)*sx),Math.ceil((ey-oy)*sy));
    gl.clearColor(.55,.82,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const sv=cine.cam;if(sc.altCam){cine.cam=sc.altCam(cine.t);calcCam();gl.uniformMatrix4fv(uM,false,VP)}
    gl.uniform3f(uT,1.1,1,.86);drawBuf(cine.altBuf,cine.altN);gl.disable(gl.SCISSOR_TEST);cine.cam=sv;calcCam();gl.uniformMatrix4fv(uM,false,VP)}
   cine.frame={x:x0,y:y0,w:x1-x0,h:y1-y0,dim:ph.dim==null?0:ph.dim}}}
 
 for(const q of cine.fx)if(q.f.at){const p=pcine(...q.f.at(cine.t));if(p){q.x=p[0];q.y=p[1]}}}
function hum(o){const sk=o.sk||0xf0c8a0,sh=o.sh||0x4f8fd6,pn=o.pn||0x35508f,hr=o.hr||0x4a2f1b,sl=o.sl||sh,sw=o.sw||0,ar=o.ar||0;
 box(-.15,0,sw,.2,.8,.24,pn);box(.15,0,-sw,.2,.8,.24,pn);box(-.15,0,sw+.06,.2,.1,.32,0x1b1b1b);box(.15,0,-sw+.06,.2,.1,.32,0x1b1b1b);
 box(0,.8,0,.62,.78,.36,sh);if(o.tie)box(0,.92,.19,.09,.52,.04,o.tie);if(o.bag)box(0,.85,-.3,.44,.58,.24,0x9a5b22);
 if(ar==0){box(-.42,.85,-sw*.8,.17,.66,.2,sl);box(.42,.85,sw*.8,.17,.66,.2,sl);box(-.42,.7,-sw*.8,.15,.18,.18,sk);box(.42,.7,sw*.8,.15,.18,.18,sk)}
 else if(ar==1){box(-.3,1.1,.3,.17,.17,.62,sl);box(.3,1.1,.3,.17,.17,.62,sl);box(-.3,1.1,.68,.15,.15,.15,sk);box(.3,1.1,.68,.15,.15,.15,sk)}
 else if(ar==2){box(-.5,1.2,0,.17,.7,.2,sl);box(.5,1.2,0,.17,.7,.2,sl);box(-.5,1.9,0,.17,.17,.18,sk);box(.5,1.9,0,.17,.17,.18,sk)}
 else if(ar==3){const w=Math.sin((o.wt||0)*9)*.1;box(-.42,.85,0,.17,.66,.2,sl);box(-.42,.7,0,.15,.18,.18,sk);box(.5+w,1.15,.05,.17,.75,.2,sl);box(.5+w*1.6,1.85,.05,.17,.17,.18,sk)}
 else if(ar==5){box(-.42,.85,0,.17,.66,.2,sl);box(-.42,.7,0,.15,.18,.18,sk);box(.5,.9,.06,.17,.45,.2,sl);box(.4,1.3,.14,.17,.42,.18,sl);box(.3,1.66,.17,.15,.15,.15,sk);box(.3,1.58,.27,.1,.24,.05,0x111111)}
 else if(ar==4){box(-.42,.85,0,.17,.66,.2,sl);box(-.42,.7,0,.15,.18,.18,sk);box(.3,.95,.3,.17,.17,.62,sl);box(.3,.95,.68,.15,.15,.15,sk)}
 box(0,1.58,0,.42,.42,.4,sk);box(0,1.88,-.02,.46,.12,.44,hr);box(0,1.6,-.2,.44,.3,.06,hr);
 box(-.1,1.7,.21,.06,.07,.04,0x222222);box(.1,1.7,.21,.06,.07,.04,0x222222);if(o.gl)box(0,1.7,.22,.4,.08,.03,0x111111);
 if(o.smile){box(0,1.48,.21,.2,.05,.03,0x7a1d1d);box(-.12,1.52,.21,.05,.05,.03,0x7a1d1d);box(.12,1.52,.21,.05,.05,.03,0x7a1d1d)}
 if(o.grin){box(0,1.48,.21,.24,.08,.03,0x7a1d1d);box(0,1.505,.215,.2,.03,.03,0xffffff);box(-.14,1.52,.21,.05,.05,.03,0x7a1d1d);box(.14,1.52,.21,.05,.05,.03,0x7a1d1d)}
 if(o.shock){box(0,1.5,.21,.1,.13,.03,0x5a1010);box(-.1,1.78,.21,.09,.03,.03,0x222222);box(.1,1.78,.21,.09,.03,.03,0x222222)}}
const PROT={sh:0x5b6b85,pn:0x2b2f3a,hr:0x5a3a22,bag:true},AGENT={sh:0x2a3a5c,pn:0x1f2a44,hr:0xa8a8a8,tie:0xc0392b,gl:true};
function car(c,taxi){box(0,.25,0,4.2,.8,1.9,c);box(-.2,1.0,0,2.3,.75,1.7,c);box(-.2,1.1,.87,2,.5,.04,0x2a3a4a);box(-.2,1.1,-.87,2,.5,.04,0x2a3a4a);box(1,1.1,0,.04,.5,1.5,0x2a3a4a);
 for(const[x,z]of[[-1.4,.95],[1.4,.95],[-1.4,-.95],[1.4,-.95]])box(x,0,z,.8,.8,.3,0x111111);if(taxi)box(-.2,1.75,0,.6,.22,.3,0xffffff);dg(2.12,.55,.6,.06,.2,.3,0xfff2b0);dg(2.12,.55,-.6,.06,.2,.3,0xfff2b0)}
function cityStatic(night){
 box(0,-.4,-20,320,.4,130,night?0x3a3d48:0x555966);box(0,0,1.5,320,.05,7,0x2c2f38);box(0,0,-3.6,320,.15,3.2,0x8b8fa0);box(0,0,7.2,320,.15,3.2,0x8b8fa0);
 for(let x=-70;x<70;x+=5)box(x,.06,1.5,2,.01,.2,0xe8e8e8);
 const bc=night?[0x2d3350,0x353b5c,0x2a2f48]:[0x5b4f7a,0x6a5a86,0x4d4470];let x=-70;
 for(let i=0;x<70;i++){const w=5+rnd(i*3)*3,h=9+rnd(i*3+1)*18;box(x+w/2,0,-9.2,w,h,8,bc[i%3]);
  const cols=Math.floor(w/1.5),rows=Math.floor(h/2.5)-1;
  if(Math.abs(x)<36||i%2==0)for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const wx=x+(k+.5)*w/cols,wy=1.4+r*2.5;
   if(rnd(i*97+r*13+k)<(night?.78:.55))gw(wx,wy,-5.17,.7,1,.06,0xffd36b);else box(wx,wy,-5.17,.7,1,.06,night?0x1d2440:0x30385a)}
  x+=w+.5}
 x=-110;for(let i=0;x<110;i++){const w=7+rnd(i+200)*5,h=18+rnd(i+300)*26;box(x+w/2,0,-26,w,h,8,night?0x20263f:0x6a5a8a);x+=w+1}
 const bands=night?[0x1b2440,0x141c36,0x0f1530,0x0b1126,0x080d1e,0x060a18]:[0xffd59a,0xf4a261,0xe76f51,0xc0476b,0x7a3f7a,0x3b2a6b];
 bands.forEach((c,k)=>gw(0,k*14,-82,420,14.5,.2,c));if(night)gw(22,36,-81,6,6,.2,0xf5f3ce);
 for(let lx=-54;lx<=54;lx+=9){box(lx,0,-2.1,.2,4.2,.2,0x3c434a);box(lx,4.1,-2.1,.8,.18,.5,0x3c434a);gw(lx,3.9,-2.1,.55,.18,.35,0xffe9a8);if(night)gw(lx,.16,-3.4,3.4,.02,2.6,0x4d4730)}}
function agency(){
 for(let i=0;i<9;i++)box(-8+i*2,-.2,0,2,.2,14,i%2?0xa5703f:0x9c6b3e);
 box(0,0,-7,18,5.2,.3,0xf3e6cf);box(-9,0,0,.3,5.2,14,0xe9d9bd);box(0,0,-6.82,18,.4,.1,0x8a5a2b);box(-.5,.01,1,7,.02,5.5,0x8a3a3a);
 box(3.2,1.2,-6.82,4.5,2.9,.12,0x5a3a22);gw(3.2,1.4,-6.74,4.1,2.5,.05,0xf4a261);gw(2.3,1.4,-6.7,.9,1.2,.04,0x7a4f8a);gw(3.6,1.4,-6.7,.7,1.8,.04,0x7a4f8a);gw(4.6,1.4,-6.7,1,.9,.04,0x7a4f8a);
 box(3.2,1.4,-6.68,.1,2.5,.05,0x5a3a22);box(3.2,2.6,-6.68,4.1,.1,.05,0x5a3a22);
 box(-3.6,1.5,-6.82,3.1,2.4,.1,0x6d4a2b);box(-3.6,1.6,-6.74,2.7,2,.05,0x8fd8ff);box(-3.6,1.6,-6.72,2.7,.85,.06,0x62c443);
 box(-4,1.75,-6.7,.9,.6,.06,0xd63c31);roof(-4,2.35,-6.68,1.1,.4,.06,0x7b2a25,0xd63c31);gw(-2.8,2.9,-6.68,.4,.4,.04,0xffd23f);
 box(0,.9,-3,4,.12,1.8,0x7b4a22);for(const[x,z]of[[-1.85,-3.8],[1.85,-3.8],[-1.85,-2.2],[1.85,-2.2]])box(x,0,z,.18,.9,.18,0x5e3817);
 box(1,.2,-2.12,1.4,.6,.04,0x6a3f1a);box(-1,.2,-2.12,1.4,.6,.04,0x6a3f1a);
 cyl(-1.6,1.02,-3.5,.22,.08,0x2f3e57);box(-1.6,1.1,-3.5,.06,.7,.06,0x2f3e57);box(-1.6,1.7,-3.4,.5,.22,.4,0x3a6ea5);gw(-1.6,1.55,-3.4,.3,.08,.25,0xffe9a8);
 box(0,.45,-4.6,1.2,.18,1.1,0x2f3e57);box(0,.6,-5.1,1.2,1.1,.18,0x2f3e57);box(-1.7,.45,-.3,1,.16,.9,0x6b4a2a);
 box(7.5,0,-5.4,1.6,3,1.1,0x9aa7b5);for(const y of[.7,1.5,2.3])box(7.5,y,-4.84,1.4,.04,.04,0x6d7885);
 cyl(-7.5,0,-5.5,.45,.7,0xb5651d,.38,10);cyl(-7.5,.7,-5.5,.5,.8,0x3f9a3a,.1,8);cyl(-7.5,1.2,-5.5,.4,.8,0x4fb043,.05,8)}
function countryside(){
 box(40,-.4,-5,330,.4,150,0x7bcf5a);box(40,0,0,330,.05,7,0x4a4d55);for(let x=-60;x<150;x+=6)box(x,.06,0,2.6,.01,.22,0xf2f2f2);
 for(let i=0;i<80;i++){const x=-40+i*2.5+rnd(i)*1.5,side=i%2?1:-1;tree(x,side*(6.5+rnd(i+50)*8),.9+rnd(i+90)*.7)}
 for(let i=0;i<9;i++)cyl(-30+i*20,0,-45-rnd(i)*10,16+rnd(i+3)*8,9+rnd(i)*7,0x6cc04a,6,14);
 for(let i=0;i<6;i++)cyl(-10+i*32,0,-85,22,30+rnd(i)*16,0x8da9c4,2,10);
 for(let i=0;i<9;i++){const w=3+rnd(i+7)*2.5,h=8+rnd(i+11)*16;box(-44+i*4.2,0,-16-rnd(i)*6,w,h,w,i%2?0xb8bfd0:0xa3aac0)}
 for(let i=0;i<5;i++){const x=20+i*22;at(x,-16,0,()=>{box(0,0,0,3,2,2.4,0xd63c31);roof(0,2,0,3.4,1.2,2.8,0x7b2a25,0xd63c31)})}
 gw(-24,18,-70,6,6,.2,0xfff2b0)}
function bus(t){box(0,.5,0,6.6,2,2.4,0xf2f2f2);box(0,1.0,0,6.62,.4,2.42,0x2b6cb0);box(0,2.5,0,6.4,.15,2.2,0xd8d8d8);
 for(let i=0;i<6;i++){box(-2.4+i*.95,1.5,1.21,.8,.7,.04,0x2a4d6e);box(-2.4+i*.95,1.5,-1.21,.8,.7,.04,0x2a4d6e)}
 box(3.31,1.4,0,.04,.9,1.9,0x2a4d6e);for(const[x,z]of[[-2.1,1.2],[2.1,1.2],[-2.1,-1.2],[2.1,-1.2]])box(x,0,z,.9,.9,.3,0x111111);
 box(-.2,1.55,1.1,.34,.34,.1,0xf0c8a0);box(-.2,1.85,1.1,.38,.1,.1,0x5a3a22);
 box(.6,2.65,0,1.2,.5,.8,0x8a5a2b);box(.6,2.9,0,1.25,.05,.1,0x5e3817);dg(3.34,.8,.7,.06,.25,.4,0xfff2b0);dg(3.34,.8,-.7,.06,.25,.4,0xfff2b0)}
const bill=()=>{box(0,0,0,.5,.03,.25,0x4caf50);box(0,.03,0,.3,.01,.15,0xa5d6a7)};
const room={sky:[.1,.07,.05],tint:[1,.93,.82]};
function ruinFarm(good){
 box(0,-.4,-10,320,.4,200,0x86b05a);box(0,0,18,3.6,.05,60,0xb89560);
 for(let i=0;i<46;i++)tree(-44+i*2.1+rnd(i)*1.4,-22-rnd(i+70)*9,1+rnd(i+9)*.7);
 for(let i=0;i<26;i++){const sd=i%2?1:-1;tree(sd*(11+rnd(i)*14),-6+i*2.2-rnd(i+5)*2,.9+rnd(i+30)*.6)}
 for(let i=0;i<7;i++)cyl(-60+i*22,0,-60-rnd(i)*10,18+rnd(i+3)*8,10+rnd(i)*8,0x6cae4a,6,14);
 for(let i=0;i<5;i++)cyl(-30+i*30,0,-100,26,36+rnd(i)*14,0x8da9c4,2,10);
 at(0,-8,0,()=>barn(good?1:0));if(!good){ruinDebris(0,-8,0);ruinJunk(0,-8)}
 for(const[x,sd]of[[-8,'L'],[8,'R']]){const q={x,z:-1,w:6,d:6};box(x,0,-1,6,.05,6,0x9bbf6a);for(const s of['L','R','B','F'])fside(q,s,good?2:((x<0&&s=='R')?1:0));
  if(good)at(x,-1,x<0?.6:-.6,()=>{box(0,.2,0,1.3,.8,.6,0xffffff);box(.3,.5,.05,.5,.4,.5,0x222222);box(0,.9,.6,.5,.5,.5,0xffffff);box(-.5,0,.2,.2,.3,.2,0xffffff);box(.5,0,-.2,.2,.3,.2,0xffffff)})}
 for(let i=0;i<44;i++){const x=-18+rnd(i*3)*36,z=-14+rnd(i*3+1)*30;if(Math.abs(x)<2.4&&z>-8)continue;if(good)box(x,0,z,.25,.2,.25,[0xff6b9a,0xffd23f,0xffffff][i%3]);else box(x,0,z,.3,.35+rnd(i)*.5,.3,i%3?0x7a9a3a:0x9a8a40)}
 box(-3,0,14,.14,1.3,.14,0x8a5a2b);at(-3,14,.5,()=>box(0,1.1,0,1.3,.6,.12,0xb8a070))}
function photo(c,dy){const f=[c.t[0]-c.e[0],c.t[1]-c.e[1],c.t[2]-c.e[2]],l=Math.hypot(...f);f[0]/=l;f[1]/=l;f[2]/=l;const d=2.1,
 x=c.e[0]+f[0]*d,z=c.e[2]+f[2]*d,cy=c.e[1]+f[1]*d-dy,r=Math.atan2(-f[0],-f[2])+Math.sin(dy*3)*.06;
 at(x,z,r,()=>{box(0,0,0,1.3,1.6,.04,0xfaf6ea);const q=.03;
  box(0,.12,q,1.1,1.36,.01,0x8fd0ff);box(.33,1.12,q+.01,.2,.2,.01,0xffe14d);
  box(-.2,.12,q+.01,.8,.62,.01,0x58a83e);box(.2,.12,q+.02,.7,.38,.01,0x6cc04a);
  box(-.18,.3,q+.03,.56,.38,.01,0xd63c31);box(-.18,.68,q+.03,.66,.1,.01,0x7b2a25);box(-.18,.78,q+.03,.46,.1,.01,0x7b2a25);box(-.18,.88,q+.03,.26,.08,.01,0x7b2a25);
  box(-.18,.3,q+.04,.14,.24,.01,0xfff3dc);box(.3,.3,q+.03,.15,.55,.01,0xcfd8dc);box(.3,.85,q+.03,.18,.06,.01,0x8fa3ad);
  box(0,.2,q+.04,1,.03,.01,0xc99a5b);box(0,.32,q+.04,1,.03,.01,0xc99a5b);for(let i=0;i<8;i++)box(-.47+i*.135,.14,q+.05,.04,.26,.01,0xc99a5b)},cy-.8)}
const RUINC=t=>({sky:[.6,.82,.95],tint:[1,.95,.88]});
const SCENES=[
 {dur:8,sky:[.23,.16,.42],tint:[1,.84,.82],build:()=>cityStatic(false),
  actors(t){const mx=-13+2.2*t;at(mx,-3.3,Math.PI/2,()=>hum({...PROT,sw:Math.sin(t*8)*.28}),Math.abs(Math.sin(t*8))*.06);
   at(32-9*t,2.9,Math.PI,()=>car(0xffc107,true));at(-34+7*t,.2,0,()=>car(0xb23a48,false))},
  cam(t){const mx=-13+2.2*t,k=sm(t/8);return{e:lp([-18,3.4,9],[mx-5,2.9,9.5],k),t:lp([-8,2.2,-3],[mx+2.2,1.5,-3.3],k)}},
  fx:[{t:1,kind:'bub',text:'👛 Мои сбережения 💰',at:t=>[-13+2.2*t,2.4,-3.3]}]},
 {dur:9,...room,build:agency,
  actors(t){const moving=t<4.9,px=Math.max(-1.8,7.5-1.9*t),r=-Math.PI/2-(Math.PI/2)*sm((t-5)/.8);
   at(px,1.6,r,()=>hum({...PROT,sw:moving?Math.sin(t*8)*.28:0}),moving?Math.abs(Math.sin(t*8))*.05:0);
   at(0,-4.2,0,()=>hum({...AGENT,ar:t>4.6?3:0,wt:t,grin:t>4.6}))},
  cam(t){const k=sm(t/9);return{e:lp([7,4.6,11.5],[3.8,3.1,8.4],k),t:lp([0,1.4,-2],[-1,1.3,-1.2],k)}},
  fx:[{t:5.5,kind:'bub',text:'Ищу ферму 🙂',at:()=>[-1,2.3,1.6],until:7.3},{t:7.4,kind:'bub',text:'Есть отличный вариант! 😁',at:()=>[0,2.4,-4.2]}]},
 {dur:9,...room,build:agency,
  actors(t){const wr=t>.6&&t<3.8,jy=t>4.2,sy=t<3.8?2.6:(t<4.05?2.6-(t-3.8)/.25*1.52:(t<4.6?1.08:Math.min(2.6,1.08+(t-4.6)*2.2)));
   at(-1.3,-1.2,Math.PI,()=>hum({...PROT,ar:jy?2:(wr?4:0),smile:t>.3}),jy?Math.abs(Math.sin((t-4.2)*6))*.35:0);at(0,-4.4,0,()=>hum({...AGENT,ar:1,grin:t>4.2}));
   box(-.1,1.02,-2.9,1.3,.02,.95,0xffffff);for(let i=0;i<5;i++)box(-.1,1.04,-3.2+i*.16,1,.005,.03,0x9aa0aa);
   if(wr){const q=(t-.6)/3.2;box(-.55+q*.9,1.06,-2.55-Math.sin(t*9)*.08-q*.2,.05,.05,.5,0x1b3b8a)}else box(-.9,1.04,-2.4,.05,.05,.5,0x1b3b8a);
   if(t>4.05)box(.3,1.035,-2.8,.55,.01,.45,0xd62828);
   box(.3,sy,-2.8,.55,.22,.45,0xb03a2e);cyl(.3,sy+.22,-2.8,.1,.5,0x5a3a22,.1,8);
   box(-1.5,1.02,-2.6,.55,.16,.38,0xd45d8a);
   for(let i=0;i<3;i++){const s0=4.9+i*.8,k=(t-s0)/.7;if(k<0)cyl(-1.5,1.18+i*.05,-2.6,.14,.04,0xffcf33,.14,10);
    else if(k<1){const x=-1.5+2.4*k,y=1.2+Math.sin(Math.PI*k)*1.1+.2*k,z=-2.6-1.1*k;cyl(x,y,z,.14,.04,0xffcf33,.14,10)}}},
  cam(t){const s=(t>4.05&&t<4.7)?Math.exp(-(t-4.05)*7)*.12:0,e=lp([4,3.4,2.8],[3,2.9,2],sm(t/9));e[0]+=Math.cos(t*70)*s;e[1]+=Math.sin(t*90)*s;return{e,t:[-.4,1.2,-2.4]}},
  fx:[{t:4.15,kind:'stamp',text:'ПРОДАНО!'},{t:5.6,kind:'bub',text:'Ура! Ферма моя! 🎉',at:()=>[-1.3,2.7,-1.2],until:7.2},{t:7.3,kind:'bub',text:'Продано! 😏',at:()=>[0,2.6,-4.4]}]},
 {dur:9,sky:[.62,.84,.97],tint:[1,.96,.9],build:countryside,
  actors(t){const bx=-4+2*t+.95*t*t;at(bx,0,0,()=>bus(t),Math.sin(t*13)*.03)},
  cam(t){const bx=-4+2*t+.95*t*t;return{e:[bx+9+t*.3,3.4,13],t:[bx-.5,1.7,0]}},
  fx:[{t:1.5,kind:'bub',text:'🚌 Еду на свою ферму! 😊',at:t=>[-4+2*t+.95*t*t,3.6,0]}]},
 {dur:10,sky:[.6,.82,.95],tint:[1,.95,.88],build:()=>ruinFarm(false),alt:()=>ruinFarm(true),altCam:t=>({e:[2.5+Math.sin(t*.5)*.4,4,22],t:[0,2.2,-8]}),
  photo:t=>({dy:2.2*sm((t-5.4)/2.2),hw:.46,hh:.62,dim:1-sm((t-5.7)/1.6)}),
  actors(t){const sk=t>7.9;at(0,5,Math.PI,()=>hum({...PROT,ar:sk?2:0,shock:sk,smile:!sk}),sk?Math.abs(Math.sin((t-7.9)*5))*.2:0)},
  cam(t){const a=sm(t/4.6),bob=t<4.6?Math.sin(t*8)*.04:0;return{e:[1.2,2+bob,lp([16],[9.2],a)[0]],t:[-.5,1.7,-3]}},
  fx:[{t:8.1,kind:'bub',text:'😱 Что это?!',at:()=>[0,2.9,5]}]},
 {dur:10,sky:[.96,.68,.45],tint:[1,.8,.7],build:()=>ruinFarm(false),
  actors(t){at(0,5,0,()=>hum({...PROT,ar:5,shock:t>3.2}))},
  cam(t){const k=sm(t/10);return{e:lp([2.2,2.3,11],[1.1,1.9,8.2],k),t:[0,1.5,3]}},
  fx:[{t:.8,kind:'bub',text:'📞 Алло? Алло?!',at:()=>[0,2.7,5],until:3.4},{t:3.5,kind:'bub',text:'📵 Не берёт трубку…',at:()=>[0,2.7,5],until:6.4},{t:6.5,kind:'bub',text:'🔨 Придётся чинить самому',at:()=>[0,2.7,5]}]}];
const SC5=SCENES[4];
const FILM=[
 {txt:'Он давно мечтал о своей ферме. Накопил денег и пошёл в агентство недвижимости.',dur:8},
 {txt:'Риелтор с улыбкой показал отличную ферму — как раз по его бюджету.',dur:9},
 {txt:'От радости он купил её за последние деньги. А риелтор, улыбаясь, сказал: «Продано!»',dur:9},
 {txt:'И вот он с радостью едет на свою новую ферму.',dur:9},
 {txt:'Он поднял фото с идеальной фермой — а за ним ждал полный бардак: сломанные заборы и амбар без крыши!',dur:10},
 {txt:'Риелтор не берёт трубку, а денег больше нет. Остаётся одно: самому всё починить и начать новую жизнь!',dur:10}];
function cineStart(i){const sc=SCENES[i];cine.sc=sc;cine.i=i;cine.t=0;cine.fired={};cine.fx=[];cine.world=!!sc.world;
 if(!sc.world)cineBuild(sc.build);if(sc.alt)cineBuildAlt(sc.alt);cine.cam=sc.cam(0);
 cine.frame=null}
let fi=0,ftm=null,fty=null,fFirst=false,fCb=null;
function filmShow(i){fi=i;const sc=FILM[i],last=i==FILM.length-1;
 cineStart(i);
 const full=tr(sc.txt);let n=0;clearInterval(fty);clearTimeout(ftm);
 ui.film={i,n:FILM.length,text:'',last,btn:tr(last?(fFirst?'Начать игру':'Закрыть'):'Далее'),skip:tr('Пропустить'),lang:lang=='ru'?'RU':'QQ'};emit();
 fty=setInterval(()=>{n+=3;ui.film={...ui.film,text:full.slice(0,n)};emit();if(n>=full.length){clearInterval(fty);if(!last)ftm=setTimeout(filmNext,Math.max(800,(sc.dur-cine.t)*1000))}},50)}
function filmNext(){if(!ui.film)return;if(fi<FILM.length-1)filmShow(fi+1);else filmEnd()}
function filmEnd(){clearInterval(fty);clearTimeout(ftm);if(!ui.film)return;ui.film=null;cine.on=false;cine.world=false;cine.fx=[];cine.frame=null;cineVP();if(cine.saveCam){Object.assign(cam,cine.saveCam);Object.assign(walk,cine.saveWalk);walk.mv=0}
 if(fFirst)store.set(INTRO_KEY,'1');ovl--;emit();const cb=fCb;fCb=null;cb&&cb()}
function playFilm(first,cb){if(walk.on)toggleWalk();ovl++;fFirst=first;fCb=cb;cine.saveCam={...cam};cine.saveWalk={...walk};cine.on=true;cineVP();filmShow(0)}
const HELP=[
 {i:'🎮',t:'Управление',l:['Одним пальцем двигай карту, двумя — приближай.','Кнопки ↺ ↻ поворачивают камеру.','👁️ — прогулка от первого лица: левый палец ходит, правый смотрит.','Тап по зданию, грядке или животным открывает действие.','💾 — сохранение: экспорт и импорт прогресса.']},
 {i:'🌾',t:'Огород',l:['Тапни грядку и выбери, что посадить: пшеница, кукуруза, морковь, клубника.','Дождись роста и собери урожай — тапни по грядке.','Урожай портится через двадцать секунд после созревания — не опаздывай!','«Засеять» в меню 🌾 сажает сразу на все пустые грядки.']},
 {i:'🐄',t:'Животные',l:['Покорми животное — через время получишь молоко, яйца или шерсть. Тапни по загону, чтобы собрать.','После нескольких продуктов животное заболевает 🤒. Купи лекарство 💊 вовремя, иначе оно умрёт.']},
 {i:'🏗️',t:'Стройки и амбар',l:['Цеха делают печенье, сыр и попкорн из твоих продуктов.','Амбар хранит всё. Когда он полон — продавай или расширяй.','Новые огороды и загоны открываются с уровнем.']},
 {i:'📋',t:'Заказы',l:['Заказы платят лучше, чем продажа из амбара.','Выполняй их за монеты и опыт. Опыт даёт новые уровни и открытия.']},
 {i:'🧾',t:'Деньги и долги',l:['Каждый день (пять минут) приходит СМС за коммуналку и кредит.','«Подтвердить» — оплатить. «Отклонить» — и придут коллекторы.','Банк 🏦 даёт кредит под двадцать процентов.']},
 {i:'🕴️',t:'Коллекторы и беды',l:['За неоплату коллекторы забирают животное — это предупреждение.','Два предупреждения терпят. Третье — банкротство, игра начнётся заново.','Иногда случаются беды: буря, пожар, лиса… Держи запас монет!']}];
let hi=0,hCb=null;
function openHelp(cb){ovl++;hCb=cb;hi=0;helpRender()}
function helpClose(){if(!ui.help)return;ui.help=null;ovl--;emit();const cb=hCb;hCb=null;cb&&cb()}
function helpRender(){const p=HELP[hi],last=hi==HELP.length-1;
 ui.help={i:hi,n:HELP.length,ic:p.i,title:tr(p.t),lines:p.l.map(x=>tr(x)),back:hi>0,next:tr(last?'Поехали!':'Далее'),backT:tr('Назад'),hd:tr('Как играть'),lang:lang=='ru'?'RU':'QQ'};emit()}
function helpNext(){if(hi<HELP.length-1){hi++;helpRender()}else helpClose()}
function helpBack(){if(hi){hi--;helpRender()}}
function refreshOvl(){if(ui.film)filmShow(fi);if(ui.help)helpRender()}
function boot(){showSplash(()=>{if(!introSeen())playFilm(true,()=>openHelp(repIntro));else if(S.rep)repIntro()})}
function initGame(){loadState(store.get(KEY));lang=store.get(KEY+'_lang')||'ru';while(S.orders.length<3)S.orders.push(newOrder());save();syncMobs();hud();boot()}
const endFrame=()=>{gl.flush();if(gl.endFrameEXP)gl.endFrameEXP()};
let last=performance.now(),acc=0;const FRAME_MS=1000/30;
let queued=false;const nextFrame=()=>{queued=true;requestAnimationFrame(loop)};
function reportErr(e){try{const m=String(e&&(e.stack||e.message)||e).slice(0,900);if(ui.err!==m){ui.err=m;emit()}}catch(x){}}
function loop(ts){queued=false;try{loopBody(ts)}catch(e){reportErr(e);if(!queued)setTimeout(nextFrame,300)}}
function loopBody(ts){if(!gl){nextFrame();return}
 if(ts-last<FRAME_MS-2){nextFrame();return}
 const dt=Math.min(.05,(ts-last)/1000);last=ts;const t=ts/1000;
 if(cine.on){cineStep(dt);if(!cine.world){cineDraw();endFrame();nextFrame();return}}
 cam.yaw+=(cam.tyaw-cam.yaw)*Math.min(1,dt*8);
 if(dirty)buildStatic();
 if(walk.on)walkStep(dt);
 updMobs(dt,t);for(const k in mobs)mobs[k].forEach((m,j)=>{const a=S.an[k].list[j];m.sick=!!a&&a.sick>0});buildDyn(t,dt);calcCam();
 const dk=cine.on?0:darkness(),mix=(a,b)=>a+(b-a)*dk,dusk=Math.sin(dk*Math.PI);
 gl.clearColor(mix(.61,.07)+dusk*.25,mix(.86,.1)-dusk*.08,mix(.96,.23)-dusk*.18,1);
 gl.uniform3f(uT,mix(1,.34)+dusk*.12,mix(1,.4),mix(1,.64)-dusk*.08);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniformMatrix4fv(uM,false,VP);
 gl.bindBuffer(gl.ARRAY_BUFFER,staticBuf);gl.vertexAttribPointer(aP,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(aC,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,staticN);
 gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);gl.bufferData(gl.ARRAY_BUFFER,f32(V),gl.DYNAMIC_DRAW);gl.vertexAttribPointer(aP,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(aC,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,V.length/6);
 if(dk>.45){glow();gl.uniform3f(uT,1,1,1);gl.bufferData(gl.ARRAY_BUFFER,f32(V),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,V.length/6)}
 if(!ovl)gameTick();labels();acc+=dt;if(acc>.3){acc=0;hud();render();smsRender()}
 endFrame();nextFrame()}
function start(){last=performance.now();nextFrame()}

export{reportErr,open_,close_,initGL,resize,start,initGame,inDown,inMove,inUp,zoomBy,rotCam,joy,toggleWalk,toggleMute,act,setLoan,setImp,modalYes,modalNo,confirmSMS,declineSMS,filmNext,filmEnd,helpNext,helpBack,helpClose,HELP,endSplash,nav,toggleLang,getLabels,getLang,cine,walk,save,tr,loadState,S};
export const getCine=()=>cine;
export const getS=()=>S;

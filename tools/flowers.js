// Flower shops: the same app as for cafés, with flower words instead of food ones.
// Usage:
//   node tools/flowers.js prep <slug>    tidy names and categories in leads/scraped/<slug>.json, add the shop to leads/shops.json
//   node tools/make-client.js <slug>     (as for any shop)
//   node tools/flowers.js patch <slug>   flower texts in clients/<slug>.json
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const [mode, slug] = process.argv.slice(2);
const SHORT = { "flower-box": "Flower box", amour: "Amour", "oversize-buket": "Оверсайз Букет", botanica: "Botanica", "royal-flowers": "Роял Флауэрс" };

if (mode === "prep") {
  const file = path.join(root, "leads", "scraped", slug + ".json");
  const s = JSON.parse(fs.readFileSync(file, "utf8"));
  const fixes = [[/Бкет/g, "Букет"], [/готензии/g, "гортензии"], [/диантысы/gi, "диантусы"], [/РОЗы крашенной/g, "крашеных роз"], [/ФРАНЦУЗКАЯ РОЗА/g, "французских роз"], [/Розовых Роз/g, "розовых роз"], [/^flower box$/i, "Мини-коробка"], [/Фрфнцузская/g, "Французская"], [/Альстрмоерия/g, "Альстромерия"]];
  const seen = {};
  s.items = s.items.map(it => {
    let name = it.name.replace(/\s+/g, " ").trim();
    for (const [a, b] of fixes) name = name.replace(a, b);
    const cut = name.match(/^(.{6,}?)[!.…]/);            // "Букет из роз. Длинный хвост…" → "Букет из роз"
    if (cut) name = cut[1].trim();
    if (name.length > 48) name = name.slice(0, 48).replace(/\s+\S*$/, "");
    name = name.replace(/[\s.,!-]+$/, "");
    let cat = it.cat;
    if (slug === "oversize-buket" || /^акци/i.test(cat)) cat = /хризант/i.test(name) ? "Хризантемы" : /гипсофил/i.test(name) ? "Гипсофила" : /роз/i.test(name) ? "Розы" : "Другие букеты";
    if (/^цветочная коробка$/i.test(name)) name = "Шляпная коробка";
    const k = cat + "|" + name.toLowerCase();
    seen[k] = (seen[k] || 0) + 1;
    if (seen[k] > 1) name += " №" + seen[k];
    const desc = String(it.desc || "").replace(/Мы всегда стараемся собирать для вас букеты из самых свежих.*$/s, "").trim();
    return { ...it, name, cat, desc };
  });
  // the first copy of a repeated name gets "№1" too
  const counts = {}; s.items.forEach(i => { const base = i.name.replace(/ №\d+$/, ""); counts[i.cat + "|" + base] = (counts[i.cat + "|" + base] || 0) + 1; });
  s.items.forEach(i => { if (!/ №\d+$/.test(i.name) && counts[i.cat + "|" + i.name] > 1) i.name += " №1"; });
  const order = ["Розы", "Хризантемы", "Гипсофила", "Другие букеты"];
  if (slug === "oversize-buket") s.items.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat));
  fs.writeFileSync(file, JSON.stringify(s, null, 1));

  const shopsFile = path.join(root, "leads", "shops.json");
  const shops = JSON.parse(fs.readFileSync(shopsFile, "utf8")).filter(x => x.slug !== slug);
  const f = s.firm;
  shops.push({ id: f.id, slug, city: "Новосибирск", name: SHORT[slug] || f.name, type: "Цветы", rating: f.rating, reviews: f.reviews, branches: 1, phones: f.phones, wa: (f.wa || [])[0] || "", tg: (f.tg || [])[0] || "", vk: (f.vk || [])[0] || "", site: (f.site || [])[0] || "", email: "", addr: f.addr, hours: f.hours, note: "", gis: "https://2gis.ru/novosibirsk/firm/" + f.id, priority: "B" });
  fs.writeFileSync(shopsFile, JSON.stringify(shops, null, 1));
  console.log(`${slug}: ${s.items.length} items, cats: ${[...new Set(s.items.map(i => i.cat))].join(", ")}`);
}

if (mode === "patch") {
  const file = path.join(root, "clients", slug + ".json");
  const c = JSON.parse(fs.readFileSync(file, "utf8"));
  const q = c.brand.name.includes("«") ? c.brand.name : `«${c.brand.name}»`;
  c.brand.tagline = "Цветы и букеты";
  c.theme.photoRatio = "1 / 1";   // bouquet photos are square and tall: a 4:3 card cuts off their top and bottom
  c.brand.searchHint = "розы, букеты…";
  c.words = { hello: "Кого порадуем?", got: "Магазин получил заказ", accepted: "Магазин принял заказ", paused: "Магазин сейчас не принимает заказы", cancelledBy: "Магазин отменил заказ", cancelled: "Отменён магазином", making: "Собираем букет", makingSub: "Флорист уже собирает ваш букет", enjoy: "Пусть радует!" };
  c.pitch.lead = "Мы перенесли ваш каталог в приложение: ваши букеты, цены и фото. Клиент заказывает за минуту, без звонка и без комиссии маркетплейсов.";
  c.pitch.points = ["Заказы сразу приходят вам в Telegram или WhatsApp", "Иконка на телефоне клиента: к 8 Марта и дню рождения заказывают у вас", "Бонусы и промокоды возвращают клиентов за следующим букетом", "Букеты, цены и акции меняются за пару минут", "Ставится на телефон без App Store"];
  c.pitch.try = "Попробуйте сами: выберите букет и оформите заказ";
  c.delivery.time = "60–120 мин"; c.delivery.minutes = 90; c.delivery.minOrder = 1500; c.delivery.freeFrom = 5000; c.delivery.price = 350;
  c.delivery.zones = [{ name: c.brand.city, time: "60–120 мин", price: "350 ₽, от 5 000 ₽ бесплатно" }];
  c.banners[0].title = "Доставка бесплатно"; c.banners[0].text = "При заказе от 5 000 ₽";
  c.banners[1].text = c.banners[1].text.replace("Попробуйте:", "Хит:");
  c.stories = (c.stories || []).map(s => ({ ...s, text: s.text.replace(" в меню", " в каталоге") }));
  const a = c.assistant;
  a.greeting = "Здравствуйте! Подскажу с выбором букета, доставкой и оплатой.";
  a.quick = ["Что посоветуете?", "Сколько ехать?", "Можно открытку?", "До скольки работаете?"];
  a.faq = a.faq.filter(x => !["аллерг", "спасибо", "открытк", "свеж"].some(k => x.keys.includes(k)));   // safe to run twice
  a.faq.find(x => x.keys.includes("посовет")).a = "Чаще всего берут вот эти:";
  a.faq.find(x => x.keys.includes("доставк")).a = "Привозим за 60–120 минут, можно к точному времени. Доставка 350 ₽, от 5 000 ₽ бесплатно.";
  a.faq.push({ keys: ["открытк", "записк", "подпис", "анонимн"], a: "Да, добавим открытку с вашим текстом бесплатно. Напишите текст в комментарии к заказу. Можем доставить анонимно." });
  a.faq.push({ keys: ["свеж", "стоят", "уход", "вода"], a: "Собираем букет в день доставки из свежих цветов. Подрежьте стебли и меняйте воду раз в день — простоит дольше." });
  a.faq.push({ keys: ["спасибо", "благодар"], a: "Пожалуйста! Пусть букет радует." });
  fs.writeFileSync(file, JSON.stringify(c, null, 1));
  console.log(`${slug}: flower texts set`);
}

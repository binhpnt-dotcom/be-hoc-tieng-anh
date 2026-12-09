// TỰ SINH bởi tools/build-sw.mjs — đừng sửa tay.
const VERSION = 'be-hoc-531db6ed97c6';
const ASSETS = ["./","./THIRD-PARTY-NOTICES.txt","./audio/en/actions.mp3","./audio/en/body.mp3","./audio/en/bugs.mp3","./audio/en/clothes.mp3","./audio/en/colors.mp3","./audio/en/farm.mp3","./audio/en/feelings.mp3","./audio/en/food.mp3","./audio/en/fruits.mp3","./audio/en/house.mp3","./audio/en/nature.mp3","./audio/en/numbers.mp3","./audio/en/people.mp3","./audio/en/phrases.mp3","./audio/en/q-actions.mp3","./audio/en/q-body.mp3","./audio/en/q-bugs.mp3","./audio/en/q-clothes.mp3","./audio/en/q-colors.mp3","./audio/en/q-farm.mp3","./audio/en/q-feelings.mp3","./audio/en/q-food.mp3","./audio/en/q-fruits.mp3","./audio/en/q-house.mp3","./audio/en/q-nature.mp3","./audio/en/q-numbers.mp3","./audio/en/q-people.mp3","./audio/en/q-sea.mp3","./audio/en/q-shapes.mp3","./audio/en/q-things.mp3","./audio/en/q-toys.mp3","./audio/en/q-veg.mp3","./audio/en/q-vehicles.mp3","./audio/en/q-wild.mp3","./audio/en/sea.mp3","./audio/en/shapes.mp3","./audio/en/things.mp3","./audio/en/topics.mp3","./audio/en/toys.mp3","./audio/en/veg.mp3","./audio/en/vehicles.mp3","./audio/en/wild.mp3","./audio/index.json","./audio/vi/actions.mp3","./audio/vi/body.mp3","./audio/vi/bugs.mp3","./audio/vi/clothes.mp3","./audio/vi/colors.mp3","./audio/vi/farm.mp3","./audio/vi/feelings.mp3","./audio/vi/food.mp3","./audio/vi/fruits.mp3","./audio/vi/house.mp3","./audio/vi/nature.mp3","./audio/vi/numbers.mp3","./audio/vi/people.mp3","./audio/vi/sea.mp3","./audio/vi/shapes.mp3","./audio/vi/things.mp3","./audio/vi/toys.mp3","./audio/vi/veg.mp3","./audio/vi/vehicles.mp3","./audio/vi/wild.mp3","./css/app.css","./data/words.json","./img/e/LICENSE-fluent-emoji.txt","./img/e/ambulance.webp","./img/e/angry.webp","./img/e/ant.webp","./img/e/apple.webp","./img/e/arm.webp","./img/e/baby.webp","./img/e/bag.webp","./img/e/ball.webp","./img/e/balloon.webp","./img/e/banana.webp","./img/e/bathtub.webp","./img/e/bear.webp","./img/e/bed.webp","./img/e/bee.webp","./img/e/beetle.webp","./img/e/bike.webp","./img/e/boat.webp","./img/e/book.webp","./img/e/bottle.webp","./img/e/bowl.webp","./img/e/bread.webp","./img/e/broccoli.webp","./img/e/brother.webp","./img/e/bubbles.webp","./img/e/bus.webp","./img/e/butterfly.webp","./img/e/cake.webp","./img/e/car.webp","./img/e/carrot.webp","./img/e/cat.webp","./img/e/caterpillar.webp","./img/e/chair.webp","./img/e/cheese.webp","./img/e/cherry.webp","./img/e/chicken.webp","./img/e/clap.webp","./img/e/climb.webp","./img/e/clock.webp","./img/e/cloud.webp","./img/e/coat.webp","./img/e/coconut.webp","./img/e/cold.webp","./img/e/cookie.webp","./img/e/corn.webp","./img/e/cow.webp","./img/e/crab.webp","./img/e/crayon.webp","./img/e/cricket.webp","./img/e/cucumber.webp","./img/e/cup.webp","./img/e/daddy.webp","./img/e/dance.webp","./img/e/deer.webp","./img/e/doctor.webp","./img/e/dog.webp","./img/e/doll.webp","./img/e/dolphin.webp","./img/e/donkey.webp","./img/e/door.webp","./img/e/dress.webp","./img/e/drum.webp","./img/e/duck.webp","./img/e/ear.webp","./img/e/eat.webp","./img/e/egg.webp","./img/e/eggplant.webp","./img/e/elephant.webp","./img/e/eye.webp","./img/e/family.webp","./img/e/finger.webp","./img/e/firefighter.webp","./img/e/firetruck.webp","./img/e/fish.webp","./img/e/flower.webp","./img/e/foot.webp","./img/e/fox.webp","./img/e/frog.webp","./img/e/garlic.webp","./img/e/giraffe.webp","./img/e/glasses.webp","./img/e/gloves.webp","./img/e/goat.webp","./img/e/grandma.webp","./img/e/grandpa.webp","./img/e/grapes.webp","./img/e/hand.webp","./img/e/happy.webp","./img/e/hat.webp","./img/e/helicopter.webp","./img/e/hippo.webp","./img/e/horse.webp","./img/e/hot.webp","./img/e/house.webp","./img/e/icecream.webp","./img/e/jellyfish.webp","./img/e/juice.webp","./img/e/kangaroo.webp","./img/e/key.webp","./img/e/kiss.webp","./img/e/kite.webp","./img/e/ladybug.webp","./img/e/leaf.webp","./img/e/leg.webp","./img/e/lemon.webp","./img/e/light.webp","./img/e/lion.webp","./img/e/lobster.webp","./img/e/mango.webp","./img/e/milk.webp","./img/e/mirror.webp","./img/e/mommy.webp","./img/e/monkey.webp","./img/e/moon.webp","./img/e/motorbike.webp","./img/e/mountain.webp","./img/e/mouth.webp","./img/e/mushroom.webp","./img/e/noodles.webp","./img/e/nose.webp","./img/e/octopus.webp","./img/e/onion.webp","./img/e/orange.webp","./img/e/panda.webp","./img/e/pants.webp","./img/e/pear.webp","./img/e/pencil.webp","./img/e/pepper.webp","./img/e/phone.webp","./img/e/pig.webp","./img/e/pineapple.webp","./img/e/plane.webp","./img/e/plate.webp","./img/e/police.webp","./img/e/potato.webp","./img/e/pumpkin.webp","./img/e/puzzle.webp","./img/e/rabbit.webp","./img/e/rain.webp","./img/e/rainbow.webp","./img/e/rice.webp","./img/e/ride.webp","./img/e/robot.webp","./img/e/rocket.webp","./img/e/run.webp","./img/e/sad.webp","./img/e/scared.webp","./img/e/scarf.webp","./img/e/sea.webp","./img/e/seal.webp","./img/e/shark.webp","./img/e/sheep.webp","./img/e/shirt.webp","./img/e/shoes.webp","./img/e/shrimp.webp","./img/e/shy.webp","./img/e/sick.webp","./img/e/silly.webp","./img/e/sing.webp","./img/e/sister.webp","./img/e/sleep.webp","./img/e/sleepy.webp","./img/e/slide.webp","./img/e/snail.webp","./img/e/snake.webp","./img/e/snow.webp","./img/e/soap.webp","./img/e/socks.webp","./img/e/sofa.webp","./img/e/soup.webp","./img/e/spider.webp","./img/e/spoon.webp","./img/e/squid.webp","./img/e/star.webp","./img/e/strawberry.webp","./img/e/sun.webp","./img/e/surprised.webp","./img/e/swim.webp","./img/e/swimsuit.webp","./img/e/teacher.webp","./img/e/teddy.webp","./img/e/thumb.webp","./img/e/tiger.webp","./img/e/tired.webp","./img/e/toilet.webp","./img/e/tomato.webp","./img/e/tongue.webp","./img/e/tooth.webp","./img/e/toothbrush.webp","./img/e/train.webp","./img/e/tree.webp","./img/e/truck.webp","./img/e/turkey.webp","./img/e/turtle.webp","./img/e/tv.webp","./img/e/ui-book.webp","./img/e/ui-cards.webp","./img/e/ui-chick.webp","./img/e/ui-eyes.webp","./img/e/ui-gift.webp","./img/e/ui-numbers.webp","./img/e/ui-palette.webp","./img/e/ui-party.webp","./img/e/ui-search.webp","./img/e/ui-sleep.webp","./img/e/ui-speaker.webp","./img/e/ui-star.webp","./img/e/ui-trophy.webp","./img/e/ui-wave.webp","./img/e/umbrella.webp","./img/e/walk.webp","./img/e/water.webp","./img/e/watermelon.webp","./img/e/wave.webp","./img/e/whale.webp","./img/e/window.webp","./img/e/worm.webp","./img/e/yoyo.webp","./img/e/zebra.webp","./img/icons/apple-touch-icon.png","./img/icons/icon-192.png","./img/icons/icon-512.png","./index.html","./js/audio.js","./js/data.js","./js/main.js","./js/nav.js","./js/screens/bye.js","./js/screens/find.js","./js/screens/home.js","./js/screens/memory.js","./js/screens/parent.js","./js/screens/reward.js","./js/screens/stickers.js","./js/screens/topic.js","./js/speech.js","./js/store.js","./js/ui.js","./manifest.webmanifest"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Safari trên iPhone đòi phản hồi từng đoạn (206) khi phát âm thanh.
async function partial(req, res) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  const size = buf.byteLength;
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return req.headers.has('range') ? partial(req, hit) : hit;
    try {
      return await fetch(req);
    } catch {
      if (req.mode === 'navigate') return (await caches.match('./')) || Response.error();
      return Response.error();
    }
  })());
});

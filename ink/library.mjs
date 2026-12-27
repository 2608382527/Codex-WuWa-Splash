// All artwork is drawn along open paths, including the small pen ornaments.
export const palettes = [
  ['光谱', ['#ff587e','#ff9760','#ffda71','#98eb92','#62d9ff','#ad99ff','#fc79d1']],
  ['晚霞', ['#ff965d','#ffc598','#ff9ca2','#f371ba','#c08dff']],
  ['潮汐', ['#54e3b2','#aaffe9','#5fdafa','#8a97ff','#dfacff']],
  ['月白', ['#e4e6ff','#feffff','#d5efff','#f1ebff']],
  ['樱吹雪', ['#fa729b','#ffb2d7','#fff4f7','#df9afb']],
  ['流萤', ['#efe394','#8cfdcb','#42e9e2','#8799ff']],
  ['藤花', ['#9676ff','#c8a2ff','#ffcdf8','#bca0ff']],
  ['绯红', ['#ff484d','#ff806b','#ff4366','#ec2e80']],
  ['琥珀', ['#fe913b','#ffc15d','#fff8c8','#ffd477','#ff984a']],
  ['深海', ['#638bff','#35caff','#87efff','#81a3ff','#7075f7']],
  ['薄荷', ['#3ad39d','#a1ffe8','#dbffdb','#50d6be']],
  ['电光', ['#53f7ef','#758aff','#cd5cff','#fa4dad']],
  ['杏桃', ['#ffae9e','#ffdfad','#fff2d1','#ffc989']],
  ['青瓷', ['#7cbdc6','#d2fff2','#c2dcf9','#78b9db']],
  ['抹茶', ['#8bd077','#d0f49a','#fff5ba','#98ebad']],
  ['星砂', ['#a896fb','#ffcff9','#ffe797','#ffa58c']],
  ['晴空', ['#5cc8ff','#94ddff','#e8fbff','#68b6fd']],
  ['糖果', ['#fc94ea','#ffb0ca','#93d9ff','#9deee6','#ffcd99']]
];

export const ornaments = {
  none: ['无', ''],
  comet: ['流星','M6 -16 Q38 -38 72 -69 L77 -89 L87 -75 L105 -74 L92 -59 L96 -42 L79 -51 L63 -42 L67 -59 L55 -70 L72 -69 M27 -8 Q49 -21 62 -35 M25 -48 Q32 -50 34 -60 Q34 -51 43 -50 Q35 -47 34 -39 Q33 -46 25 -48'],
  heart: ['心动','M46 -48 C36 -97 1 -79 9 -47 Q13 -27 42 -5 C67 -23 101 -44 90 -68 C78 -88 59 -73 46 -48 M87 -85 L98 -96 M96 -77 L109 -79'],
  cat: ['猫耳','M9 -48 L14 -91 Q33 -82 43 -67 Q54 -69 66 -65 L93 -90 L94 -46 C115 11 -10 12 9 -48 M29 -38 L30 -32 M67 -38 L67 -32 M39 -25 Q45 -17 50 -27 Q54 -18 61 -26 M3 -33 L-7 -37 M4 -26 L-7 -22 M94 -34 L106 -37 M94 -25 L105 -20'],
  moon: ['月牙','M68 -91 C18 -92 -5 -27 39 -11 Q75 5 101 -38 C54 -15 34 -66 68 -91 M85 -92 Q83 -72 67 -68 Q82 -66 84 -49 Q87 -64 103 -68 Q89 -70 85 -92'],
  blossom: ['樱花','M49 -56 Q22 -81 48 -93 L54 -84 L63 -92 Q80 -77 60 -55 Q82 -76 102 -59 L93 -51 L100 -46 Q91 -27 63 -42 Q86 -31 81 -9 L69 -13 L67 -3 Q44 -8 53 -38 Q40 -7 19 -13 L22 -23 L11 -24 Q10 -43 41 -46 Q12 -40 5 -63 L15 -66 L13 -77 Q33 -80 49 -56 M53 -49 L55 -47'],
  ribbon: ['蝴蝶结','M44 -53 C-9 -119 -3 -8 42 -43 M62 -53 C118 -106 113 -8 63 -43 M44 -56 C38 -37 65 -31 62 -53 Q58 -64 44 -56 M48 -40 Q44 -14 14 -6 L22 -19 L11 -20 Q34 -23 42 -40 M60 -39 Q81 -36 93 -6 L80 -14 L79 -3 Q68 -29 54 -36'],
  wing: ['羽翼','M2 -11 Q22 -15 25 -55 Q72 -59 100 -95 Q101 -65 59 -47 Q82 -54 91 -61 Q91 -36 45 -30 Q67 -29 77 -33 Q69 -10 28 -17 L18 -6'],
  planet: ['星环','M9 -18 C22 5 128 -61 111 -73 Q105 -79 82 -69 M25 -31 C-1 -96 94 -113 95 -50 M93 -38 C85 -4 54 7 34 -14 M21 -40 Q0 -22 9 -18 M19 -98 L19 -76 M8 -87 L30 -87']
};

export const suggestions = [
  ['二次元', [
    ['Welcome, Rover','漂泊者','wing'],
    ['Hello, Trailblazer','开拓者','planet'],
    ['Dear Traveler','旅行者','comet'],
    ['Phoebe','菲比','ribbon'],
    ['Firefly','流萤','heart'],
    ['Next stop, the stars','星海列车','comet'],
    ['Sakura days','樱花日记','blossom'],
    ['Under the same moon','同一轮月亮','moon'],
    ['Neko time!','猫咪时间','cat']
  ]],
  ['常用英文', [
    ['hello world','你好，世界','none'],
    ['Welcome back','欢迎回来','none'],
    ['Good morning','早上好','none'],
    ['Hello, sunshine!','你好，阳光','heart'],
    ['Make a wish','许个愿吧','comet'],
    ['One more chapter','再翻一页','none'],
    ['See you tomorrow','明天见','moon'],
    ['Have a nice day','今天愉快','none'],
    ['Dream big','大胆做梦','planet']
  ]],
  ['写给自己', [
    ['Hello, Codex','启动工坊','none'],
    ['Ready to code?','准备好了吗','none'],
    ['From idea to life','让灵感成真','wing'],
    ['A fresh start','新的开始','blossom'],
    ['Stay curious','保持好奇','cat'],
    ['Keep going','继续前进','none'],
    ['One step at a time','一步一步来','none'],
    ['Time to create','开始创作','comet'],
    ['This is my story','我的故事','heart']
  ]]
];

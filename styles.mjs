// Keep keys stable across saved projects. Each order selects one reveal field in film.mjs.
function preset(name, category, description, order, front, drift, style, timing, palette) {
 const [t1,t2,t3,penEnd,z1=2.3,z2=1.44]=timing;
 const [paper,ink,glow,secondary,accent]=palette;
 return {
  name,category,description,order,
  motion:{front,drift,colors:[glow,secondary],penEnd},
  // Detail, subject and zoom are supplied by the user's own camera marks.
  direction:[style,'','',null,null,null,[null,t1,z1,t2,z2,t3],[paper,ink,glow]],
  accent,gap:.3,custom:true
 };
}
export const presets={
 spring:preset('樱花电影','花木','樱瓣随风飘散，暖光从左上角晕开',4,'spring','petal','电影',
   [1.12,2.63,4.91,3.84],['#fff5ef','#643a48','#e57f9d','#8ecfba','#ffdaed']),
 wisteria:preset('紫藤手绘','花木','淡紫花瓣垂落，色彩顺着藤影铺开',7,'wisteria','wisteria','手绘',
   [1.22,2.74,4.82,3.72],['#fcf6ff','#4b3555','#a95a8a','#9e92df','#e1d2ff']),
 meteor:preset('流星星轨','光影','星光沿斜线划过，画面从夜色中浮现',5,'meteor','meteor','PV',
   [.9,2.46,4.1,3.88],['#101c37','#d4efff','#81dbff','#54c6f2','#9fe5ff']),
 ripple:preset('水面涟漪','自然','涟漪从落笔处荡开，气泡缓缓上浮',15,'tide','bubble','PV',
   [1.33,2.92,4.58,3.81],['#141e3b','#dcefff','#d8a8f7','#80cfec','#bde5ff']),
 lantern:preset('琥珀灯火','光影','灯火从下方升起，琥珀色暖光轻轻摇曳',10,'lantern','lantern','手绘',
   [1.13,2.59,4.72,3.84],['#fff4d9','#5b352a','#ce6a32','#ffca6d','#ffcf93']),
 snow:preset('冬日飘雪','自然','雪点缓缓飘落，冷白晨光掠过画面',3,'frost','snow','电影',
   [1.25,2.76,5.12,3.8],['#f0f9ff','#303f56','#539cac','#77b2ec','#c9f2ff']),
 maple:preset('枫叶流丹','花木','红枫打着旋落下，暖色从右往左铺开',14,'maple','maple','电影',
   [1.16,2.69,4.95,3.79,2.68,1.55],['#fff1da','#6a321e','#e15d38','#ffae43','#ffc082']),
 rain:preset('雨幕微光','自然','枫叶穿过斜雨，水面泛起圈圈波纹',9,'rain','rain','电影',
   [1.21,2.67,4.87,3.76,2.19,1.4],['#193649','#d1edfc','#79ced8','#9bbce5','#b5f5fc']),
 shutter:preset('快门光圈','光影','取景框对准细节，八叶光圈旋开',0,'shutter','shutter','PV',
   [.78,2.04,4.13,3.62,3.02,1.34],['#161d2a','#e8eef3','#e7bf89','#97cfe5','#ffda9a']),
 orbit:preset('星环漫游','创意','星点沿椭圆轨道运行，星环围绕主体展开',19,'orbit','orbit','电影',
   [1.37,2.83,5.21,3.91,2.37,1.61],['#1f1439','#f6e3ff','#b8a0ff','#ffafc9','#efcbff']),
 grove:preset('林间碎光','花木','新叶翻飞，林间光斑在画上缓慢游移',8,'grove','leaves','电影',
   [1.29,2.89,5.18,3.86,2.15,1.42],['#f7fae4','#2d5744','#82af5d','#f3d37b','#c8f69e']),
 aurora:preset('极光夜幕','自然','青紫光带舒展起伏，星点在夜幕中明灭',13,'aurora','aurora','电影',
   [1.42,3.08,5.47,3.95,2.03,1.51],['#0a2541','#cafff3','#62e7c3','#b289ff','#99ffdd']),
 prism:preset('棱镜折光','光影','棱面依次显色，虹彩碎片折射流光',18,'prism','prism','PV',
   [.93,2.15,4.24,3.67,2.95,1.42],['#28214d','#f5f6ff','#8adcff','#ffa7cf','#acf5ff']),
 ink:preset('水墨洇染','创意','墨色沿纸纹洇开，飞白间浮现原画',11,'ink','ink','手绘',
   [1.38,2.94,5.33,3.96,2.21,1.47],['#f6f2e7','#1c282b','#506060','#9a9d8b','#f8deba']),
 butterfly:preset('蝶舞花径','花木','蝴蝶振翅穿过花影，淡粉色从左下漫开',17,'butterfly','butterfly','手绘',
   [1.12,2.55,4.82,3.82,2.62,1.53],['#fff4f5','#55315e','#bb619a','#f5b68d','#ffc3e5']),
 fireflies:preset('夏夜流萤','自然','点点萤火拖着微光，在草木间闪烁',16,'fireflies','fireflies','手绘',
   [1.34,2.79,5.06,3.9,2.8,1.65],['#0d302e','#e0fbc5','#c7f47f','#5fe6be','#e6ff9e']),
 train:preset('车窗掠影','光影','窗格与光轨向一侧掠过，夕色渐显',6,'train','train','电影',
   [.98,2.34,4.55,3.74,2.22,1.31],['#261e39','#ffebda','#ff9c61','#b39de6','#ffd4ae']),
 confetti:preset('彩纸庆典','创意','彩纸从落笔点迸开，缤纷纸带翻转飘落',12,'confetti','confetti','PV',
   [.86,2.28,4.36,3.65,2.52,1.37],['#fff2e8','#793853','#f05b73','#43bebb','#ffd89c']),
 binary:preset('数码脉冲','创意','扫描线点亮网格，像素块逐列显色',1,'binary','binary','PV',
   [.72,2.02,4.04,3.53,2.86,1.32],['#091e29','#cbfff6','#3ff3de','#6784ff','#76fff1']),
 feather:preset('羽落云端','创意','白羽随气流起伏，画面从云雾里渐显',2,'feather','feather','手绘',
   [1.46,3.11,5.55,4.02,2.13,1.39],['#e9f1ff','#354676','#b194d7','#ffccaa','#ede2ff'])
};
// A full layout pairs an opening with a separate atmosphere. Old recipe IDs
// remain stable, so switching back to a saved brush or colour preset is safe.
const editions=[
 ['build','ink','绘本初稿','手绘一件物品，分四步让整幅图长出来','物语'],
 ['manga','confetti','彩漫连载','斜分三格，细节与反应镜头先后合页','漫剪'],
 ['portrait','shutter','即刻相纸','一张带白边的小相纸逐渐显影、贴满画面','物语'],
 ['trainride','train','夏日列车','坐在电车里看窗框、电线杆和远景相对滑动','物语'],
 ['depth','grove','林中景深','把人物从远景分开，错位推近后合焦','物语'],
 ['bloom','spring','春樱结界','花形窗口沿画面次第绽放','物语'],
 ['fan','wisteria','紫藤扇面','打开折扇，从每一根扇骨间看到原画','物语'],
 ['gate','lantern','月下纸门','推开木格纸门，留一盏暖灯','物语'],
 ['glitch','binary','深夜频道','失真的横条与扫描波重新拼出整张图','漫剪'],
 ['slats','prism','光刃分割','八道斜切画面从两侧交错滑入','漫剪'],
 ['starlight','meteor','星座来信','在夜幕连出星图，循亮点唤醒画面','漫剪'],
 ['filmstrip','maple','旧日放映室','一卷胶片旋转过片，停在有故事的一帧','漫剪'],
 ['page','butterfly','翻开的手账','翻动的纸角带出完整插画','物语'],
 ['lake','ripple','湖心倒影','先看晃动的倒影，再看水面上的真实景色','漫剪'],
 ['cue','aurora','应声切镜','每句对白带出一个镜头，交替呼应两处细节','漫剪']
];
for(const [opening,base,name,description,category] of editions){
 presets['scene_'+opening]={...presets[base],base,opening,name,description,category};
}

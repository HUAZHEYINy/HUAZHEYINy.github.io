/* idea_slop 的游戏清单。加一个新游戏：
   1. 在 games/ 下新建一个文件夹，里面放游戏的 index.html 和一张 cover.jpg（16:9）。
   2. 在下面的数组里照样子加一项。首页会自动多出一张卡片。
   The game list for idea_slop. To add a game: make a folder under games/ holding its
   index.html and a 16:9 cover.jpg, then add one entry below. */
/* 点赞和评论的后端地址（idea-slop-api 部署后的网址）。留空时首页不显示点赞和评论。
   The address of the deployed idea-slop-api. While empty, the home page shows no likes or comments. */
window.IDEA_SLOP_API = 'https://idea-slop-api.huazheyiny.workers.dev';

window.IDEA_SLOP_GAMES = [
  {
    id: 'greykeep',
    path: 'greykeep/',
    cover: 'greykeep/cover.jpg',
    added: '2026-12',
    title: { zh: '坚持七天就出现龙', en: 'Seven Days, Then a Dragon' },
    kind: { zh: '第一人称射击 · 单机', en: 'First-person shooter · single player' },
    blurb: {
      zh: '守住一座灰石城堡七天。每回合开打前用赏金买枪、给英雄学技能，然后对付四族魔军。第七天，一条龙会飞过城墙。',
      en: 'Hold a grey stone keep for seven days. Before each round, spend your bounty on guns and pick a hero skill, then fight off four monster factions. On day seven a dragon comes over the wall.'
    },
    how: {
      zh: ['电脑：WASD 移动，鼠标瞄准，左键开火，F 放连锁闪电', '手机：横屏，左手摇杆移动，右手拖动瞄准，点按钮开火', '准备阶段买装备、学技能，然后开打'],
      en: ['Computer: WASD to move, mouse to aim, left click to fire, F casts chain lightning', 'Phone: hold it sideways, left thumb moves, right thumb drags to aim, tap the buttons to fire', 'In the buy phase, pick gear and a skill, then start the round']
    },
    note: {
      zh: '电脑用键盘鼠标，手机横屏用触控。游戏内文字目前只有中文。',
      en: 'Keyboard and mouse on a computer, touch controls on a phone held sideways. In-game text is Chinese only for now.'
    }
  }
];

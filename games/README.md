# idea_slop

小游戏合集，线上地址：https://huazheyiny.github.io/games/

A small collection of browser games, live at https://huazheyiny.github.io/games/

## 目录 Layout

```
games/
  index.html      首页（默认中文，可切英文） the home page, Chinese by default, English on a switch
  games.js        游戏清单 the game list
  greykeep/       坚持七天就出现龙 · Seven Days, Then a Dragon
    index.html
    three.min.js  three.js r128, MIT License, Copyright 2010-2021 Three.js Authors
    cover.jpg
```

## 加一个新游戏 Adding a game

1. 在 `games/` 下新建文件夹，放进游戏的 `index.html` 和一张 16:9 的 `cover.jpg`。
2. 在 `games.js` 的数组里照已有条目加一项。
3. 提交并推送到 `master`，一两分钟后线上生效。

1. Make a folder under `games/` holding the game's `index.html` and a 16:9 `cover.jpg`.
2. Add one entry to the array in `games.js`, following the existing one.
3. Commit and push to `master`. The live site updates in a minute or two.

## 点赞和评论 Likes and comments

首页每张游戏卡片下面可以显示点赞、点踩和评论，数据存在仓库根目录 `idea-slop-api/` 里的后端。
后端部署好并把网址填进 `games.js` 的 `window.IDEA_SLOP_API` 之前，这一栏不显示。加新游戏时，还要把它的 id 加进 `idea-slop-api/wrangler.toml` 的 `GAMES`。

Each game card can show thumbs up, thumbs down and comments, stored by the backend in `idea-slop-api/` at the repo root.
Nothing shows until that backend is deployed and its address is set as `window.IDEA_SLOP_API` in `games.js`. A new game's id must also be added to `GAMES` in `idea-slop-api/wrangler.toml`.

## 注意 Heads-up

这个仓库的根目录是 2020 年 Hexo 生成的博客。如果以后再用 `hexo deploy` 强制推送，`games/` 会被覆盖掉，部署前先把它备份或加进 Hexo 的 `source/`。

The repo root is a Hexo blog generated in 2020. A future `hexo deploy` force-push would wipe `games/`, so back it up or move it into Hexo's `source/` first.

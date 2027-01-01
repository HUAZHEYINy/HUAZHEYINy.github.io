# idea_slop

小游戏合集，线上地址：https://huazheyiny.github.io/games/

A small collection of browser games, live at https://huazheyiny.github.io/games/

## 目录 Layout

```
games/
  index.html      首页（中英双语） the home page, Chinese and English
  games.js        游戏清单 the game list
  greykeep/       是男人就坚持7天 · Be a Man: Hold Out 7 Days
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

## 注意 Heads-up

这个仓库的根目录是 2020 年 Hexo 生成的博客。如果以后再用 `hexo deploy` 强制推送，`games/` 会被覆盖掉，部署前先把它备份或加进 Hexo 的 `source/`。

The repo root is a Hexo blog generated in 2020. A future `hexo deploy` force-push would wipe `games/`, so back it up or move it into Hexo's `source/` first.

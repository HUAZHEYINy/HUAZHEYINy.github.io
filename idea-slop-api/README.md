# idea-slop-api

idea_slop 首页的点赞和评论后端。Cloudflare Workers + D1，免费额度足够个人站用。
The likes-and-comments backend for the idea_slop home page. Cloudflare Workers with a D1 database.

## 现状 Status

已经部署在 https://idea-slop-api.huazheyiny.workers.dev ，数据库是 D1 的 `idea-slop`。`IP_SALT` 已设置；`ADMIN_TOKEN` 还没设，所以删除接口目前是关着的。要用它，运行 `npx wrangler secret put ADMIN_TOKEN`。
Deployed at https://idea-slop-api.huazheyiny.workers.dev with the D1 database `idea-slop`. `IP_SALT` is set. `ADMIN_TOKEN` is not, so the delete endpoint is off until you run `npx wrangler secret put ADMIN_TOKEN`.

下面的步骤只在重新部署或搬到别的账号时需要。
The steps below are only for redeploying or moving to another account.

## 部署 Deploy

需要一个 Cloudflare 账号和 Node.js。在这个文件夹里运行：
You need a Cloudflare account and Node.js. Run these in this folder:

```sh
npx wrangler login
npx wrangler d1 create idea-slop          # 把输出里的 database_id 填进 wrangler.toml
npx wrangler d1 execute idea-slop --remote --file=schema.sql
npx wrangler secret put IP_SALT           # 随便一串随机字符，用来给 IP 做哈希
npx wrangler secret put ADMIN_TOKEN       # 你自己定的管理口令，删评论时用
npx wrangler deploy                       # 会打印出网址，形如 https://idea-slop-api.<你的子域>.workers.dev
```

然后把打印出的网址填进 `games/games.js` 的 `window.IDEA_SLOP_API`，提交并推送，首页就会出现点赞和评论。
Then put the printed address into `window.IDEA_SLOP_API` in `games/games.js`, commit and push.

口令和盐只通过 `wrangler secret put` 设置，不要写进任何文件。
Set the token and the salt only with `wrangler secret put`. Never write them into a file.

## 管理评论 Moderating

评论是直接显示的。看到不合适的，用评论的 id 删掉：
Comments show up at once. To remove one, delete it by id:

```sh
curl "https://<你的网址>/v1/comments?game=greykeep&limit=50"                 # 列出评论和 id
curl -X DELETE -H "Authorization: Bearer <ADMIN_TOKEN>" "https://<你的网址>/v1/comments/<id>"
```

## 规则 Rules built in

- 一个浏览器算一个投票人，可以改票或撤回。同一个地址每天最多新增 20 个投票人。
- 评论最长 500 字，昵称最长 24 字，最多带 2 个链接。同一个地址每分钟 3 条、每天 30 条。
- 不保存 IP，只保存加盐哈希，用来限速。
- 只有 `wrangler.toml` 里 `ALLOWED_ORIGINS` 列出的网站能调用；只有 `GAMES` 列出的游戏能收到点赞和评论。加新游戏时把它的 id 加进 `GAMES` 再 `npx wrangler deploy`。

- One browser is one voter and can change or withdraw its vote. One address can add at most 20 new voters a day.
- Comments are at most 500 characters, names 24, with at most 2 links. One address gets 3 comments a minute and 30 a day.
- No IP address is stored, only a salted hash used for rate limits.
- Only sites in `ALLOWED_ORIGINS` may call the API, and only games in `GAMES` accept votes and comments. Add a new game's id to `GAMES`, then run `npx wrangler deploy`.

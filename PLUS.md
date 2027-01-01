# LibreTV Plus 使用说明

基于 LibreSpark/LibreTV v2.24.6。保留原项目许可证。Plus 版支持平铺筛选、地区多选、清空搜索恢复片单、按更新时间或评分排序，以及本地专辑。未配置预置点播源时回到原版推荐。

## 本机使用

使用 Node.js 22 或 24，在项目目录执行以下命令。

```sh
npm ci
npm run build
npm run start:local
```

打开 http://127.0.0.1:18880 。端口被占用时可执行 `PORT=18881 npm run start:local`。本机模式只绑定 IPv4 回环地址，进程生成临时密码并在服务端建立会话。本机其他用户和程序也能访问。不要将该端口转发、共享或挂到反向代理后。

常规部署请按 README 配置强密码和 `npm start`，不会开启本机模式。独立打包的 Docker 镜像不包含本机启动脚本。

## 数据配置

在项目根目录创建不提交到 Git 的 `.env.local`，仅填写你有权使用的数据源。以下地址仅作格式示例。

```dotenv
DEFAULT_SOURCES=[{"name":"示例点播","url":"https://example.org/api.php/provide/vod"}]
DEFAULT_LIVE_SOURCES=[{"name":"示例直播","url":"https://example.org/live.m3u"}]
LIBRETV_ALBUMS_FILE=/path/to/albums.json
```

配置变更后重启服务。源地址会发给已登录客户端，请勿放入私密凭据。片单读取前 6 个非成人预置源，每源最多 12 页，每页最多 50 条，同名同年份去重。默认缓存 30 分钟。初次显示 72 部，滚动加载。最新指资源更新时间，评分取源提供的豆瓣评分，分数仅供参考。第三方源可能缺失或误标信息。

专辑 JSON 应放在代码库及 public 目录之外。键是专辑名，影片按数组顺序排列。只有 title 必填，cover、rating、year 均为可选字符串。使用你有权展示的内容。专辑中的片名用于搜索，收录不保证有可播线路。仓库不分发第三方片单和媒体。

```json
{"我的片单":[{"title":"示例电影","year":"2025","rating":"8.0"}]}
```

## 开发验证

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## 更新记录

首次迁移增加独立本机启动方式、点播片单聚合、专辑入口、响应式筛选和地区搜索。保留原版直播订阅和手动添加点播源功能。

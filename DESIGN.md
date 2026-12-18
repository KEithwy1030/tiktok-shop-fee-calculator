# DESIGN.md — TikTok Shop Fee Calculator（2026-12-18 改版）

气质：「创作者取景框」。浅灰紫底、青=到手/玫红=费用双色分工、取景框四角括住计算卡、直播红点。
防撞：与 ebay 冷灰白钴蓝账行、whatnot 黑紫竞拍舞台、EPR 深港蓝绿金地图全不同（底色/字体/骨架/卡片/按钮五项全异）。

## Token
- --bg:#f1eef7 --ink:#241d33 --cyan:#0097a3（到手） --rose:#e91e4c（费用） --muted:#6a6280
- 字体：Baloo 2 标题 / Quicksand 正文，数字 tabular
- 骨架：窄列 580px 竖屏卡片流；结果在卡顶，输入在下；手机吸底结果条+分享
- 视觉图（随输入动）：百格图（每 $100 买家付款拆到手/费率/创作者/成本）+ 保本刻度尺（价格针 vs break-even 针，粉/青区）
- 交互：费率点选 chip（6%/5%），结果可分享（URL 参数+复制/系统分享）
- 文案 686 词；护标题/canonical/OG/GA4 G-QF09F08XRE/结构化（WebApplication+FAQPage）/费率 6%/5%
- 部署：Cloudflare Pages，node scripts/deploy-pages.mjs --run（带 worker/routes）
- 视觉锚点 v2（2026-12-19 资产重判）：撤卡顶横幅图。照片退为配角、进竖屏手机取景框（9:15.2 手机框+LIVE 牌+取景四角+右侧互动栏），与编号输入并排——卖家在直播里卖货，框里就是买家看到的画面，费从这一单出。桌面框宽166px，手机116px且框内文案隐藏，首屏输入+到手全可见。资产仍 assets/creator-live-desk.webp（1080x462，约54KB，object-position 31% 竖裁创作者+产品）。盲评86。

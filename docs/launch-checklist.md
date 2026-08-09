# Nomad OS 上线执行清单

配合 [LAUNCH.md](./LAUNCH.md) 和 [GO-LIVE.md](./GO-LIVE.md) 使用。代码侧已完成
的项标记 `[x]`，需要真实账号或域名才能完成的项标记 `[ ]` 并列出 TODO。

## 1. 代码基线

- [x] 审查未提交改动并修复明显问题（数据同步首次登录迁移、生产环境检查、占位邮箱）
- [x] 按功能拆分提交，不包含 `.env.local`、`node_modules`、`.next`
- [x] `npm run lint`、`npm run typecheck`、`npm test` 通过

## 2. 生产环境检查

- [x] `scripts/check-production-env.mjs` 支持 Creem 优先和 Stripe 优先两条路径
- [x] Creem 模式要求 `NEXT_PUBLIC_CREEM_CHECKOUT_PRO`、`CREEM_API_KEY`、
      `CREEM_WEBHOOK_SECRET`、`CREEM_PRO_PRODUCT_IDS`
- [x] Stripe 模式要求 `STRIPE_SECRET_KEY`、`NEXT_PUBLIC_STRIPE_PRO_PRICE_ID`、
      `STRIPE_WEBHOOK_SECRET`
- [x] `NEXT_PUBLIC_APP_URL` 必须是 `https` 且不能指向 localhost
- [ ] 填写真实环境变量后运行 `npm run check:production` 通过

## 3. Supabase

- [x] `supabase/schema.sql` 已启用 `profiles` RLS，普通用户没有更新策略
- [x] `src/lib/schema.test.ts` 静态守卫 RLS 与 plan 约束
- [x] `src/lib/data-store/supabase.test.ts` 覆盖本地模式与登录后云同步切换
- [ ] 创建 Supabase 项目（建议 EU 区域）并执行 `supabase/schema.sql`
- [ ] 开启 email magic link 登录
- [ ] 配置 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`、
      `SUPABASE_SERVICE_ROLE_KEY`
- [ ] 用测试账号确认：未登录本地可用，登录后 `user_state` 首次同步成功

## 4. 支付闭环

- [x] Creem checkout、webhook、Customer Portal 代码路径存在
- [x] Stripe checkout、webhook、Customer Portal 代码路径存在
- [x] `/api/checkout` 单测覆盖 Creem、Stripe、未登录、未配置分支
- [ ] 创建 Creem Pro 月付和年付产品
- [ ] 配置 `CREEM_*`、`NEXT_PUBLIC_CREEM_CHECKOUT_PRO`
- [ ] 注册 webhook `POST /api/webhooks/creem`
- [ ] 按 `docs/PAYMENT-TEST.md` 用测试卡跑通“购买→升级→取消→退款→降级”

## 5. 邮件

- [x] 未配置 Resend 时提醒邮件返回 `EMAIL_NOT_CONFIGURED`，界面降级不报错
- [x] `EMAIL_FROM` 缺失或仍为占位值时拒绝发送
- [x] 隐私请求入库后可选发送 Resend 通知，通知失败不阻塞请求
- [ ] 配置 `RESEND_API_KEY`、真实 `EMAIL_FROM`、`PRIVACY_REQUESTS_NOTIFY_EMAIL`
- [ ] 实测提醒邮件、隐私请求通知和每用户限流

## 6. 合规

- [x] `/privacy` 与 `/terms` 从 `NEXT_PUBLIC_SUPPORT_EMAIL`、
      `NEXT_PUBLIC_LEGAL_ENTITY` 渲染联系信息，三语可用
- [x] 隐私请求表单已本地化，未配置 Supabase 时提示改用邮件
- [x] Cookie 同意条支持接受/拒绝，默认不加载分析脚本
- [x] 设置页提供云账号删除流程（`POST /api/account/delete`）
- [x] `docs/compliance/privacy-ops.md` 已更新为可填写清单
- [ ] 填写真实主体名称、支持邮箱、生产域名
- [ ] 验证隐私请求表单、删除账号（删除请求/Supabase 后台）、导出数据、Cookie 同意

## 7. SEO 与分析

- [x] `sitemap.xml` 覆盖 `/pricing`、`/privacy`、`/terms`、全部工具页和城市页
- [x] `robots.txt` 指向生产 sitemap，并屏蔽工作台内部页面
- [x] Plausible/Umami 分析在 Cookie 同意后启用，默认不采集
- [x] 埋点：注册、创建停留、添加交易、打开定价、发起 checkout、checkout 完成
- [ ] 在 Google Search Console 与 Bing Webmaster 验证域名
- [ ] 提交 `https://<your-domain>/sitemap.xml`
- [ ] 配置 `NEXT_PUBLIC_ANALYTICS_PROVIDER` 与对应域名

## 8. 发布验证

- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test`
- [x] `npm run build`
- [x] `npm run validate:data`
- [x] `npm run validate:rules`
- [x] `npm run security`
- [ ] `npm run check:production`（需真实环境变量）
- [x] `npm run test:e2e`
- [ ] Vercel 部署并完成首轮回归

## 每日记录

| 日期 | 完成事项 | 新反馈 | 阻塞点 | 明日第一件事 |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |

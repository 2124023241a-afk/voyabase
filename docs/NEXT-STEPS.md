# Voyabase 下一步执行计划

当前产品功能代码已完成，剩余工作主要是真实环境配置、支付闭环、部署与上线验证。按以下顺序执行。

## 第 0 步：确认当前开发基线

`main` 已包含当前产品代码基线。每个独立开发单元使用单独分支，从最新的
`main` 开始，并只提交本单元涉及的文件。

```bash
git status
git switch main
git pull --ff-only
git switch -c <type>/<short-description>
```

完成后确认：

- `.env.local` 没有被跟踪或提交。
- `node_modules` 和 `.next` 没有被提交。
- 本单元的质量门禁通过后再使用 scoped `git add` 和 conventional commit。

## 第 1 步：创建并配置 Supabase

操作人：你需要注册 Supabase；数据库脚本可以由我整理。

1. 在 https://supabase.com 创建项目，区域建议选择 EU。
2. 打开 SQL Editor，执行 `supabase/schema.sql`。
3. 打开 Authentication，启用 Email 登录，开启 Magic Link。
4. 把以下变量写入 Vercel 或 `.env.local`：

```text
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

5. 验证：
   - 未登录时个人工作台仍可正常使用。
   - 登录后本地数据会同步到 `user_state`。
   - `profiles.plan` 不能从客户端修改。

## 第 2 步：配置 Creem 或 Stripe

操作人：你需要注册并创建产品；Webhook 地址和代码由我提供。

### Creem 优先

1. 创建产品：
   - Personal Pro Monthly
   - Personal Pro Annual
   - Employer 5 Seats Monthly
   - Employer 5 Seats Annual
2. 配置环境变量：

```text
CREEM_API_KEY=creem_...
CREEM_WEBHOOK_SECRET=whsec_...
CREEM_PRO_PRODUCT_IDS=prod_pro_monthly,prod_pro_annual
CREEM_CHECKOUT_PRO=https://creem.io/payment/prod_pro
NEXT_PUBLIC_CREEM_CHECKOUT_PRO=https://creem.io/payment/prod_pro
CREEM_EMPLOYER_PRODUCT_IDS=prod_employer_monthly,prod_employer_annual
NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER=https://creem.io/payment/prod_employer
```

3. 注册 Webhook：

```text
POST https://<your-domain>/api/webhooks/creem
```

4. 按 `docs/PAYMENT-TEST.md` 跑通：
   - Personal Pro 购买、升级、取消、退款。
   - Employer 购买后 `organizations.billing_plan` 变为 `employer`。
   - 取消后降回 `free`。

### Stripe 备选

```text
STRIPE_SECRET_KEY=sk_...
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_EMPLOYER_PRICE_ID=price_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

注册 Webhook：

```text
POST https://<your-domain>/api/stripe/webhook
```

## 第 3 步：配置 Resend 与站点身份

操作人：你需要注册 Resend 并提供真实域名邮箱。

```text
RESEND_API_KEY=re_...
EMAIL_FROM=Voyabase <reminders@<your-domain>>
PRIVACY_REQUESTS_NOTIFY_EMAIL=support@<your-domain>
NEXT_PUBLIC_SUPPORT_EMAIL=support@<your-domain>
NEXT_PUBLIC_LEGAL_ENTITY=<真实主体名称>
```

验证：

- 提醒邮件可以发送。
- 隐私请求提交后能收到通知。
- 未配置时仍显示优雅降级提示。

## 第 4 步：部署到 Vercel

操作人：你需要域名和 Vercel 账号；部署配置由我协助。

1. 把仓库推送到 GitHub。
2. 在 Vercel 导入项目。
3. 配置生产环境变量。
4. 设置 `NEXT_PUBLIC_APP_URL=https://<your-domain>`。
5. 绑定域名并确认 HTTPS。
6. 在部署环境执行：

```bash
npm run check:production
npm run test:e2e
```

7. 确认以下页面正常：

```text
/
/pricing
/privacy
/terms
/tools/*
/cities/*
/team
/invite/*
```

## 第 5 步：SEO 与合规

操作人：你需要验证域名所有权；sitemap 和 robots 已生成。

1. Google Search Console 添加域名并验证。
2. Bing Webmaster Tools 添加域名并验证。
3. 提交 `https://<your-domain>/sitemap.xml`。
4. 更新 `public/.well-known/security.txt` 中的真实联系邮箱。
5. 可选配置 Plausible 或 Umami：

```text
NEXT_PUBLIC_ANALYTICS_PROVIDER=plausible
NEXT_PUBLIC_ANALYTICS_DOMAIN=<your-domain>
```

## 第 6 步：种子用户与支付回归

1. 邀请 10-15 名种子用户。
2. 完成 5 场 15 分钟访谈。
3. 至少完成 3 笔真实支付。
4. 在 `docs/PAYMENT-TEST.md` 记录结果。
5. 修复首批体验问题。

## 第 7 步：公开发布

1. 准备 Product Hunt 文案、截图、60 秒演示视频。
2. 准备 Founder 首评。
3. 安排种子用户在发布日发布真实评价。
4. 发布后 24 小时内回复评论。

## 执行分工

| 事项 | 谁来做 |
| --- | --- |
| 代码、API、Schema、Webhook | 我 |
| 注册 Supabase/Creem/Stripe/Resend | 你 |
| 域名、DNS、Vercel 部署 | 你提供账号，我协助配置 |
| 真实支付测试 | 你操作测试卡，我核对数据和日志 |
| SEO 验证 | 你操作后台，我提供 sitemap 和提交地址 |

每完成一个阶段，我会更新 `docs/launch-checklist.md` 并重新运行相关检查。

# Voyabase 上线执行手册

本手册按步骤展开，每一步都写明操作入口、具体命令、需要填写的值，以及完成标准。

## 第 0 步：提交当前代码

### 做什么
把当前 `feat/dual-mode-employer` 分支的完整改动保存成提交，并推送到远程。

### 具体操作

```bash
cd C:\Users\ASUS\Documents\project4
git status
```

确认以下内容没有被提交：

```text
.env.local
node_modules
.next
test-results
```

然后执行：

```bash
git add -A
git commit -m "feat: complete personal and employer dual-mode product"
git push -u origin feat/dual-mode-employer
```

### 完成标准

- 远程仓库能看到 `feat/dual-mode-employer`。
- `git status` 干净或只剩不需要提交的文件。
- 本地仍能通过：

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## 第 1 步：Supabase

### 1.1 注册并创建项目

1. 打开 https://supabase.com。
2. 注册账号，进入 Dashboard。
3. 点击 New Project。
4. 填写项目名称，例如 `voyabase`。
5. 设置数据库密码并保存。
6. Region 选择欧盟区域，例如 `eu-central-1`。
7. 等待项目创建完成。

### 1.2 执行数据库脚本

1. 打开 Supabase Dashboard。
2. 左侧点击 SQL Editor。
3. 打开本地文件 `supabase/schema.sql`。
4. 全选并复制全部内容。
5. 粘贴到 SQL Editor。
6. 点击 Run。
7. 确认输出中没有红色错误。

该脚本会创建：

```text
profiles
user_state
stripe_events
privacy_requests
organizations
organization_members
organization_invites
```

### 1.3 开启 Magic Link 登录

1. 左侧进入 Authentication。
2. 点击 Providers。
3. 找到 Email。
4. 打开 Email provider。
5. 确认 Magic Link 可用。
6. 保存设置。

### 1.4 配置重定向地址

1. Authentication > URL Configuration。
2. Site URL 填生产地址：

```text
https://<your-domain>
```

3. Redirect URLs 添加：

```text
https://<your-domain>/**
http://localhost:3012/**
```

### 1.5 获取密钥

1. 左侧 Project Settings > API。
2. 复制以下三个值：

```text
Project URL
anon public key
service_role key
```

### 1.6 配置环境变量

在 Vercel 或 `.env.local` 中写入：

```text
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

不要把 `service_role key` 提交到 Git。

### 1.7 本地验证

```bash
npm run dev
```

打开 http://localhost:3012：

1. 不登录，确认个人工作台正常。
2. 创建一个停留。
3. 点击登录，输入邮箱，发送 Magic Link。
4. 打开邮件链接登录。
5. 登录后确认本地数据出现在 `user_state`。

验证方法：

1. Supabase Dashboard > Table Editor。
2. 打开 `user_state`。
3. 确认当前用户有一行记录。
4. 打开 `profiles`，确认有对应用户，且 `plan` 为 `free`。

### 1.8 验证 RLS

在 Supabase SQL Editor 执行：

```sql
select * from public.profiles;
```

使用普通用户登录后应只能看到自己的行，不能修改自己的 `plan`。

## 第 2 步：Creem 支付

### 2.1 注册 Creem

1. 打开 https://creem.io。
2. 注册个人账号。
3. 完成身份验证。
4. 在 Dashboard 创建产品。

### 2.2 创建产品

需要创建四个产品：

| 产品名 | 类型 | 用途 |
| --- | --- | --- |
| Personal Pro Monthly | 订阅 | 个人月付 |
| Personal Pro Annual | 订阅 | 个人年付 |
| Employer 5 Seats Monthly | 订阅 | 雇主月付 |
| Employer 5 Seats Annual | 订阅 | 雇主年付 |

每个产品设置：

```text
Name: 按上表填写
Price: 月付或年付价格
Billing: recurring
```

### 2.3 获取产品 ID 和 Checkout URL

产品创建后，在 Creem 产品页面找到：

```text
Product ID
Checkout URL
```

例如：

```text
prod_pro_monthly
https://creem.io/payment/prod_pro_monthly
```

### 2.4 获取 API Key 和 Webhook Secret

1. Creem Dashboard > Settings > API Keys。
2. 复制 `CREEM_API_KEY`。
3. 进入 Webhook 设置。
4. 生成 `CREEM_WEBHOOK_SECRET`。

### 2.5 配置环境变量

```text
CREEM_API_KEY=creem_...
CREEM_WEBHOOK_SECRET=whsec_...
CREEM_PRO_PRODUCT_IDS=prod_pro_monthly,prod_pro_annual
CREEM_CHECKOUT_PRO=https://creem.io/payment/prod_pro_monthly
NEXT_PUBLIC_CREEM_CHECKOUT_PRO=https://creem.io/payment/prod_pro_monthly
CREEM_EMPLOYER_PRODUCT_IDS=prod_employer_monthly,prod_employer_annual
NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER=https://creem.io/payment/prod_employer_monthly
CREEM_CUSTOMER_PORTAL_URL=https://www.creem.io/my-orders/login
CREEM_API_BASE=https://api.creem.io/v1
```

### 2.6 注册 Webhook

在 Creem Webhook 设置中添加：

```text
POST https://<your-domain>/api/webhooks/creem
```

确保事件包含：

```text
checkout.completed
subscription.active
subscription.paid
subscription.canceled
subscription.expired
subscription.past_due
```

### 2.7 测试 Personal Pro

1. 打开 `/pricing`。
2. 点击 Upgrade to Pro。
3. 使用 Creem 测试卡完成购买。
4. 回到 Supabase，打开 `profiles`。
5. 确认该用户 `plan` 变为 `pro`。

### 2.8 测试 Employer

1. 登录后打开 `/team`。
2. 创建组织。
3. 点击 Upgrade to Employer。
4. 完成购买。
5. 回到 Supabase，打开 `organizations`。
6. 确认该组织 `billing_plan` 变为 `employer`。

### 2.9 测试取消和降级

1. 打开 Creem Customer Portal。
2. 取消订阅。
3. 触发 `subscription.canceled`。
4. 回到 Supabase，确认：

```text
profiles.plan 降回 free
organizations.billing_plan 降回 free
```

把测试结果记录到 `docs/PAYMENT-TEST.md`。

## 第 2 步备选：Stripe

如果使用 Stripe：

1. 注册 Stripe 账号。
2. 创建 Pro 订阅 Price。
3. 创建 Employer 订阅 Price。
4. 配置环境变量：

```text
STRIPE_SECRET_KEY=sk_...
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_EMPLOYER_PRICE_ID=price_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

5. 注册 Webhook：

```text
POST https://<your-domain>/api/stripe/webhook
```

6. 测试流程与 Creem 相同。

## 第 3 步：Resend

### 3.1 注册 Resend

1. 打开 https://resend.com。
2. 注册账号。
3. 添加并验证你的域名。
4. 创建 API Key。

### 3.2 配置环境变量

```text
RESEND_API_KEY=re_...
EMAIL_FROM=Voyabase <reminders@<your-domain>>
PRIVACY_REQUESTS_NOTIFY_EMAIL=support@<your-domain>
NEXT_PUBLIC_SUPPORT_EMAIL=support@<your-domain>
NEXT_PUBLIC_LEGAL_ENTITY=<真实主体名称>
```

### 3.3 验证

1. 在工作台点击发送提醒邮件。
2. 确认邮箱收到摘要。
3. 在 `/privacy` 提交一条数据请求。
4. 确认收到通知邮件。
5. 连续发送超过每小时 5 次，确认返回限流提示。

## 第 4 步：Vercel 部署

### 4.1 推送代码

如果还没有合并到主分支：

```bash
git checkout main
git merge feat/dual-mode-employer
git push origin main
```

### 4.2 导入 Vercel

1. 打开 https://vercel.com。
2. 点击 Add New Project。
3. 导入 GitHub 仓库。
4. Framework 自动识别为 Next.js。
5. 点击 Deploy。

### 4.3 配置环境变量

在 Vercel Project > Settings > Environment Variables 添加：

```text
NEXT_PUBLIC_APP_URL
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
CREEM_API_KEY
CREEM_WEBHOOK_SECRET
CREEM_PRO_PRODUCT_IDS
CREEM_CHECKOUT_PRO
NEXT_PUBLIC_CREEM_CHECKOUT_PRO
CREEM_EMPLOYER_PRODUCT_IDS
NEXT_PUBLIC_CREEM_CHECKOUT_EMPLOYER
RESEND_API_KEY
EMAIL_FROM
PRIVACY_REQUESTS_NOTIFY_EMAIL
NEXT_PUBLIC_SUPPORT_EMAIL
NEXT_PUBLIC_LEGAL_ENTITY
```

### 4.4 绑定域名

1. Vercel Project > Settings > Domains。
2. 添加 `https://<your-domain>`。
3. 按 Vercel 提示配置 DNS：

```text
子域名：CNAME -> cname.vercel-dns.com
根域名：按 Vercel 提供的 A/AAAA 记录
```

4. 等待 DNS 生效。
5. 确认 HTTPS 可用。

### 4.5 生产检查

在部署环境执行：

```bash
npm run check:production
npm run test:e2e
```

确认页面：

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

## 第 5 步：SEO 与 Analytics

### 5.1 Google Search Console

1. 打开 https://search.google.com/search-console。
2. 添加域名资源。
3. 按 DNS 验证。
4. 提交：

```text
https://<your-domain>/sitemap.xml
```

### 5.2 Bing Webmaster

1. 打开 https://www.bing.com/webmasters。
2. 导入 Google 站点或手动添加。
3. 提交同一个 sitemap。

### 5.3 security.txt

编辑 `public/.well-known/security.txt`，把占位邮箱换成真实邮箱，然后重新部署。

### 5.4 Analytics

Plausible：

```text
NEXT_PUBLIC_ANALYTICS_PROVIDER=plausible
NEXT_PUBLIC_ANALYTICS_DOMAIN=<your-domain>
```

Umami：

```text
NEXT_PUBLIC_ANALYTICS_PROVIDER=umami
NEXT_PUBLIC_UMAMI_URL=<umami-url>
NEXT_PUBLIC_UMAMI_WEBSITE_ID=<website-id>
```

确认未同意 Cookie 前不发请求。

## 第 6 步：种子用户与支付回归

1. 准备 10-15 人名单。
2. 每人提供 Founding Member 优惠。
3. 完成 5 场 15 分钟访谈。
4. 记录漏斗：

```text
注册
创建停留
添加交易
打开定价
发起 checkout
完成 checkout
```

5. 至少完成 3 笔真实支付。
6. 把结果记录到 `docs/PAYMENT-TEST.md`。
7. 修复首批体验问题。

## 第 7 步：Product Hunt 发布

1. 准备一句话定位。
2. 录制 60 秒演示视频。
3. 准备工作台首屏截图。
4. 写发布文案和标签。
5. 准备 Founder 首评。
6. 让种子用户发布真实评价。
7. 选择工作日发布。
8. 发布后 24 小时内回复评论。

## 最终检查清单

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run validate:data
npm run validate:rules
npm run security
npm run check:production
npm run test:e2e
```

全部通过后，更新 `docs/launch-checklist.md` 和 `docs/GO-LIVE.md`，进入正式发布。

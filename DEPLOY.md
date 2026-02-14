# lolchampionanalyzer.com 部署指南

## 📦 文件说明

| 文件 | 用途 |
|------|------|
| `lol-website-dist.zip` | **部署文件** - 解压后直接上传到托管平台 |
| `lol-website-source.zip` | **源代码** - 完整Vite+React项目，可本地修改后重新构建 |

---

## 🚀 推荐方案: Vercel 部署 (最简单, 免费)

### 步骤 1: 上传代码到 GitHub
```bash
# 解压源代码
unzip lol-website-source.zip
cd lol-website

# 初始化 Git
git init
git add .
git commit -m "LOL Champion Analyzer 2026"

# 推送到 GitHub (先在 GitHub 创建仓库)
git remote add origin https://github.com/YOUR_USERNAME/lol-champion-analyzer.git
git push -u origin main
```

### 步骤 2: 连接 Vercel
1. 打开 https://vercel.com → 用 GitHub 登录
2. 点击 **"Add New Project"**
3. 选择刚创建的仓库 `lol-champion-analyzer`
4. Framework Preset 自动识别为 **Vite** → 点击 **Deploy**
5. 等待 ~30 秒自动构建完成

### 步骤 3: 绑定自定义域名
1. 在 Vercel 项目 → **Settings** → **Domains**
2. 输入 `lolchampionanalyzer.com` → 点击 **Add**
3. Vercel 会显示需要配置的 DNS 记录

### 步骤 4: 配置 DNS (在域名注册商处)
在你购买域名的平台 (GoDaddy/Namecheap/Cloudflare 等) 添加:

| 类型 | 名称 | 值 |
|------|------|-----|
| A | @ | `76.76.21.21` |
| CNAME | www | `cname.vercel-dns.com` |

> DNS 生效需要 5 分钟到 48 小时，通常 10 分钟内

### 步骤 5: 验证
- 访问 https://lolchampionanalyzer.com ✅
- Vercel 自动配置 HTTPS/SSL 证书 ✅
- 每次 push 代码自动重新部署 ✅

---

## 🔄 备选方案: Netlify 部署

1. 打开 https://app.netlify.com
2. 直接拖拽 `dist` 文件夹到页面
3. Site Settings → Domain Management → 添加 `lolchampionanalyzer.com`
4. DNS 配置同上 (Netlify 会给你具体的 DNS 值)

---

## 🔄 备选方案: Cloudflare Pages

1. 打开 https://pages.cloudflare.com
2. 连接 GitHub 仓库
3. Build command: `npm run build`
4. Build output: `dist`
5. Custom Domains 绑定 `lolchampionanalyzer.com`

> 如果域名在 Cloudflare 管理，DNS 配置最快 (秒级生效)

---

## 🏠 本地开发

```bash
cd lol-website
npm install
npm run dev      # 本地预览 http://localhost:5173
npm run build    # 重新构建 → dist/
npm run preview  # 预览构建结果
```

---

## ⚠️ 域名购买提醒

如果还没买 `lolchampionanalyzer.com`，推荐:
- **Namecheap** - 便宜，.com 约 $9/年
- **Cloudflare Registrar** - 成本价，无加价
- **Google Domains** (现 Squarespace) - 简单直观

---

## 📊 网站技术参数

- **框架**: React 19 + Vite 7
- **构建产物**: 293KB JS (89KB gzip) + 0.5KB CSS
- **首次加载**: ~90KB (gzip)
- **SEO**: 完整 meta tags + Open Graph + Twitter Card
- **性能**: 纯前端静态站, 无需后端服务器
- **兼容**: Chrome/Firefox/Safari/Edge 现代浏览器

# Git 推送参考 · 2026-06-15

## 仓库信息

- **URL**: `https://github.com/394388997/monirensheng.git`
- **分支**: `master`
- **认证**: Personal Access Token (`ghp_...`)

## 推送命令

```bash
# 标准推送（需挂 VPN 代理 127.0.0.1:7897）
git -c http.proxy="http://127.0.0.1:7897" -c https.proxy="http://127.0.0.1:7897" push origin master
```

## 首次配置（一劳永逸）

```bash
git config --global http.proxy "http://127.0.0.1:7897"
git config --global https.proxy "http://127.0.0.1:7897"
```

配置后直接 `git push` 即可，无需每次加代理参数。

## 凭证管理

在新设备首次推送时，GitHub 会要求密码 → 粘贴 Personal Access Token。

生成新的 Token：https://github.com/settings/tokens → Generate new token (classic) → 勾选 `repo` → 复制 `ghp_...`

```bash
# 方式一：URL 嵌入 token
git remote set-url origin "https://394388997:YOUR_TOKEN@github.com/394388997/monirensheng.git"
# 推送完成后清理
git remote set-url origin "https://github.com/394388997/monirensheng.git"

# 方式二：GitHub CLI
gh auth login
gh auth setup-git
```

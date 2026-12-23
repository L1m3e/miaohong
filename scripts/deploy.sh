#!/usr/bin/env bash
#
# 发布到服务器。
#   scripts/deploy.sh             正式发布
#   scripts/deploy.sh --dry-run   走一遍流程，只列出要上传的文件，不真的上传
#
# macOS 自带的 bash 是 3.2，rsync 是 openrsync，所以只用两者都支持的写法。
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n==> %s\n' "$1"; }
fail() {
  printf '\n发布停止：%s\n' "$1" >&2
  exit 1
}

dry_run=false
case "${1:-}" in
  '') ;;
  --dry-run) dry_run=true ;;
  *) fail "不认识的参数 $1。可以用的只有 --dry-run。" ;;
esac

# ---------------------------------------------------------------- 1. 读取配置
step '读取 .env.deploy'
[ -f .env.deploy ] || fail '没有找到 .env.deploy。请复制 .env.deploy.example，再填上真实的值。'
# shellcheck disable=SC1091
source ./.env.deploy
for name in DEPLOY_HOST DEPLOY_USER DEPLOY_KEY DEPLOY_PATH DEPLOY_URL; do
  [ -n "${!name:-}" ] || fail ".env.deploy 里缺少 $name。"
done

key="${DEPLOY_KEY/#\~/$HOME}"
path="${DEPLOY_PATH%/}/"
url="${DEPLOY_URL%/}"
target="$DEPLOY_USER@$DEPLOY_HOST"
[ -f "$key" ] || fail "找不到密钥文件 $key。"
case "$key$path" in *[[:space:]\'\"]*) fail '密钥路径和目标文件夹里不能有空格或引号。' ;; esac
[ "$path" != / ] || fail 'DEPLOY_PATH 不能是根目录。'

# BatchMode：需要输入密码时直接失败，不会卡住等输入
ssh_command="ssh -i $key -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=10"

# ---------------------------------------------------------------- 2. 检查服务器
# 放在测试前面：连不上就马上知道，不用先等测试跑完
step "连接服务器 $target"
status=0
output=$($ssh_command "$target" "
  [ -d '$path' ] || exit 11
  [ -w '$path' ] || exit 12
  command -v rsync >/dev/null || exit 13
" 2>&1) || status=$?

case "$status" in
  0) echo '可以连接，目标文件夹可以写入。' ;;
  11) fail "服务器上没有 $path 这个文件夹。" ;;
  12) fail "用户 $DEPLOY_USER 不能写入 $path。请检查这个文件夹的所有者。" ;;
  13) fail '服务器上没有安装 rsync。' ;;
  *)
    printf '%s\n' "$output" >&2
    case "$output" in
      *'Host key verification failed'*)
        fail "这台电脑还不认识服务器，或者服务器的指纹变了。请先手动登录一次，核对指纹：
  ssh -i $key $target" ;;
      *'Permission denied'*)
        fail '连上了服务器，但是登录被拒绝。请检查 DEPLOY_USER 和 DEPLOY_KEY。' ;;
      *)
        fail '连不上服务器。
  服务器只允许从你家的网络用 SSH 登录，请依次检查：
  1. 现在连的是家里的 Wi-Fi，不是手机热点或学校网络。
  2. VPN 和代理已经关掉。
  3. 如果确实在家，可能是家里的公网 IP 变了，要在 AWS 的 Security Group 里更新 22 端口允许的 IP。' ;;
    esac ;;
esac

# ---------------------------------------------------------------- 3. 测试和 build
step '检查有没有未提交的改动'
if [ -z "$(git status --porcelain)" ]; then
  echo '没有。'
elif $dry_run; then
  echo '有。这次是试运行，继续。'
else
  git status --short
  fail '还有没提交的改动。先提交，这样线上的版本才能对应到一个 commit。'
fi

step '测试和 build'
npm run check || fail '测试或 build 没有通过，没有上传任何文件。'

build=$(sed -n 's/.*<meta name="build" content="\([^"]*\)".*/\1/p' dist/index.html)
[ -n "$build" ] || fail 'dist/index.html 里没有版本号。'

# ---------------------------------------------------------------- 4. 上传
# -r 包含子文件夹，-t 保留修改时间（没变的文件下次会跳过），-z 压缩，-O 不改文件夹的时间。
# 不加 --delete：旧的 assets 要留着，正开着网页的人还会用到。
upload() { rsync -rtzO -e "$ssh_command" --exclude '.DS_Store' "$@"; }

if $dry_run; then
  step "试运行：下面是会上传的文件（版本 $build）"
  upload --dry-run -v dist/ "$target:$path"
  printf '\n试运行结束，没有上传任何文件。\n'
  exit 0
fi

step '上传 index.html 以外的文件'
upload --exclude '/index.html' dist/ "$target:$path" || fail '上传中断。线上还是旧版本，可以直接重新运行。'
echo '完成。'

# index.html 引用新的 assets，所以要等 assets 全部就位以后再换
step '上传 index.html，切换到新版本'
upload dist/index.html "$target:$path" || fail '上传中断。线上还是旧版本，可以直接重新运行。'
echo '完成。'

# ---------------------------------------------------------------- 5. 检查线上
step "检查 $url"
live=$(mktemp)
trap 'rm -f "$live"' EXIT
fetch() { curl -fsS --compressed --max-time 15 --retry 4 --retry-delay 2 --retry-all-errors "$@"; }

fetch -o "$live" "$url/" || fail "文件已经上传，但是 $url 打不开。请检查域名和 Caddy 的配置。"
cmp -s "$live" dist/index.html || fail "$url 能打开，但不是刚上传的版本。请检查 Caddy 返回的是不是 $path。"

for asset in $(grep -oE '/assets/[^"]+' dist/index.html); do
  fetch -o /dev/null "$url$asset" || fail "首页是新版本，但是 $asset 打不开。"
done

cache_of() {
  local value
  value=$(fetch -o /dev/null -D - "$1" | tr -d '\r' | sed -n 's/^[Cc]ache-[Cc]ontrol: *//p' | tail -1)
  echo "${value:-没有设置}"
}
echo "首页的缓存设置：  $(cache_of "$url/")"
echo "assets 的缓存设置：$(cache_of "$url$asset")"

printf '\n发布成功：%s，版本 %s\n' "$url" "$build"

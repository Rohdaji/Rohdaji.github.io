#!/bin/sh
# 커밋 -> 풀 -> 푸시를 한 번에 합니다.
# 사용법: git up "커밋 메시지"  (메시지를 빼면 날짜와 시간이 들어갑니다)

cd "$(dirname "$0")" || exit 1

stop() {
  echo "[중단] $1" >&2
  exit 1
}

branch=$(git symbolic-ref --quiet --short HEAD) || stop "브랜치가 선택되어 있지 않습니다."
git_dir=$(git rev-parse --git-dir) || exit 1

if [ -d "$git_dir/rebase-merge" ] || [ -d "$git_dir/rebase-apply" ] || [ -f "$git_dir/MERGE_HEAD" ]; then
  stop "끝나지 않은 병합이나 리베이스가 있습니다. git status로 확인하세요."
fi

echo "[1/3] 커밋"

# VS Code가 넣은 사진 경로를 사이트와 RSS에서 쓰는 경로로 바꿉니다.
# 카테고리 폴더 안의 글은 ../../assets/images/ 로 들어갑니다.
for post in _posts/*.md _posts/*/*.md; do
  if grep -qE '\]\((\.\./)+assets/images/' "$post" 2>/dev/null; then
    sed -i -E 's#\]\((\.\./)+assets/images/#](/assets/images/#g' "$post" || stop "사진 경로를 바꾸지 못했습니다: $post"
  fi
done

# 웹 글쓰기(CMS)는 줄바꿈을 줄 끝 \ 로 저장하기도 하는데, 이 블로그는 엔터만으로 줄이 바뀌어 \가 화면에 보입니다.
# 코드 블록(``` 또는 ~~~ 안)의 \는 명령어 줄 잇기일 수 있으니 건드리지 않습니다.
for post in _posts/*.md _posts/*/*.md; do
  [ -f "$post" ] || continue
  fixed=$(awk '
    /^[ \t]*(```|~~~)/ { code = !code; print; next }
    !code && /(^|[^\\])\\\r?$/ { cr = sub(/\r$/, ""); sub(/\\$/, ""); if (cr) $0 = $0 "\r"; changed = 1 }
    { print }
    END { exit !changed }' "$post") || continue
  printf '%s\n' "$fixed" >"$post" || stop "줄 끝 \\를 지우지 못했습니다: $post"
done

git add -A || stop "파일을 추가하지 못했습니다."

if git diff --cached --quiet; then
  echo "커밋할 변경이 없습니다."
else
  # 비밀번호나 키가 들어 있을 수 있는 파일은 올리지 않습니다. 삭제는 허용합니다.
  secrets=$(git -c core.quotePath=false diff --cached --name-only --no-renames --diff-filter=d |
    grep -iE '(^|/)(\.env(\..*)?|id_(rsa|dsa|ecdsa|ed25519)|credentials\.json|settings\.local\.json|[^/]*\.(pem|key|p12|pfx))$')
  if [ -n "$secrets" ]; then
    git reset -q
    echo "$secrets" >&2
    stop "위 파일에 비밀 정보가 있을 수 있어 커밋하지 않았습니다. .gitignore에 추가한 뒤 다시 실행하세요."
  fi

  git -c core.quotePath=false diff --cached --name-status
  git commit -q -m "${1:-update $(date '+%Y-%m-%d %H:%M')}" || stop "커밋하지 못했습니다."
fi

echo "[2/3] 풀"
git ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null
remote=$?
if [ "$remote" -eq 2 ]; then
  echo "원격에 없는 새 브랜치라서 풀을 건너뜁니다."
elif [ "$remote" -ne 0 ]; then
  stop "원격 저장소에 연결하지 못해 푸시하지 않았습니다. 커밋은 내 컴퓨터에 남아 있습니다."
elif ! git pull --rebase origin "$branch"; then
  if [ -d "$git_dir/rebase-merge" ] || [ -d "$git_dir/rebase-apply" ]; then
    git rebase --abort || stop "풀을 되돌리지 못했습니다. git status로 확인하세요."
    stop "원격 변경과 충돌해 풀을 취소했습니다. 커밋은 내 컴퓨터에 남아 있고, 푸시하지 않았습니다."
  fi
  stop "풀에 실패해 푸시하지 않았습니다. 위 오류를 확인하세요."
fi

echo "[3/3] 푸시"
git push -u origin "$branch" || stop "푸시에 실패했습니다. 커밋은 내 컴퓨터에 남아 있습니다."

echo "[완료] $branch: $(git log -1 --format='%h %s')"

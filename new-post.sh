#!/bin/sh
# 새 글 파일을 만들고 VS Code로 엽니다.
# 사용법: git new 글-주소 "글 제목" 카테고리

cd "$(dirname "$0")" || exit 1

stop() {
  echo "[중단] $1" >&2
  exit 1
}

categories=$(sed -n 's/^- name: *//p' _data/categories.yml | tr -d '\r')
names=$(echo $categories)

[ $# -eq 3 ] && [ -n "$2" ] || stop "사용법: git new 글-주소 \"글 제목\" 카테고리  (제목은 따옴표로 감싸세요)
카테고리: $names"

slug=$1
title=$2
category=$(printf '%s\n' "$categories" | grep -ixF -- "$3" | head -1)
[ -n "$category" ] || stop "없는 카테고리입니다: $3
카테고리: $names"

printf '%s' "$slug" | LC_ALL=C grep -qE '^[a-z0-9]+(-[a-z0-9]+)*$' ||
  stop "글 주소에는 영어 소문자, 숫자, -만 쓸 수 있습니다. 예: opnsense-vlan"

# 카테고리 페이지 주소(/blog/network/ 등)와 겹치면 안 됩니다.
if sed -n 's/^  slug: *//p' _data/categories.yml | tr -d '\r' | grep -qxF -- "$slug"; then
  stop "카테고리 주소와 같아서 쓸 수 없습니다: $slug"
fi

# 날짜가 달라도 글 주소가 같으면 사이트에서 겹칩니다.
for old in _posts/[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]-"$slug".md; do
  [ ! -e "$old" ] || stop "같은 주소의 글이 이미 있습니다: $old"
done

file="_posts/$(date '+%Y-%m-%d')-$slug.md"
safe_title=$(printf '%s' "$title" | sed 's/\\/\\\\/g; s/"/\\"/g')

printf -- '---\ntitle: "%s"\ndate: %s\ncategory: %s\ntags: []\n---\n\n\n' "$safe_title" "$(date '+%Y-%m-%d %H:%M:%S %z')" "$category" >"$file" ||
  stop "파일을 만들지 못했습니다: $file"

echo "[완료] $file"

# 윈도우에서는 Code.exe가 먼저 잡힐 수 있어서 명령줄용 bin/code를 씁니다.
editor=$(command -v code)
cli="$(dirname "$editor")/bin/code"
[ -x "$cli" ] && editor=$cli

if [ -z "$editor" ] || ! "$editor" -r -g "$file:8"; then
  echo "VS Code로 열지 못했습니다. 위 파일을 직접 여세요."
fi

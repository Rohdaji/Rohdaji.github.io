#!/bin/sh
# 새 글 파일을 만들고 VS Code로 엽니다.
# 사용법: git new 글-주소 "글 제목" 카테고리 [하위-카테고리]

cd "$(dirname "$0")" || exit 1

stop() {
  echo "[중단] $1" >&2
  exit 1
}

# 한 줄에 "카테고리<탭>하위-카테고리"씩 나열합니다. 하위가 없는 줄은 카테고리 자체입니다.
tab=$(printf '\t')
pairs=$(tr -d '\r' <_data/categories.yml | awk '
  /^- name:/ { sub(/^- name: */, ""); category = $0; print category "\t"; next }
  /^ +- name:/ { sub(/^ +- name: */, ""); print category "\t" $0 }')
names=$(printf '%s\n' "$pairs" | awk -F '\t' '$2 == "" { printf "%s ", $1 }')

{ [ $# -eq 3 ] || [ $# -eq 4 ]; } && [ -n "$2" ] ||
  stop "사용법: git new 글-주소 \"글 제목\" 카테고리 [하위-카테고리]  (제목은 따옴표로 감싸세요)
카테고리: $names"

slug=$1
title=$2
category=$(printf '%s\n' "$pairs" | awk -F '\t' -v want="$3" '$2 == "" && tolower($1) == tolower(want) { print $1; exit }')
[ -n "$category" ] || stop "없는 카테고리입니다: $3
카테고리: $names"

subs=$(printf '%s\n' "$pairs" | awk -F '\t' -v c="$category" '$1 == c && $2 != "" { printf "%s ", $2 }')
subcategory=
if [ $# -eq 4 ]; then
  subcategory=$(printf '%s\n' "$pairs" | awk -F '\t' -v c="$category" -v want="$4" '$1 == c && $2 != "" && tolower($2) == tolower(want) { print $2; exit }')
  [ -n "$subcategory" ] || stop "$category에 없는 하위 카테고리입니다: $4
하위 카테고리: ${subs:-없음} (새로 만들려면 _data/categories.yml에 추가하세요)"
fi

printf '%s' "$slug" | LC_ALL=C grep -qE '^[a-z0-9]+(-[a-z0-9]+)*$' ||
  stop "글 주소에는 영어 소문자, 숫자, -만 쓸 수 있습니다. 예: opnsense-vlan"

# 날짜가 달라도 글 주소가 같으면 사이트에서 겹칩니다.
for old in _posts/[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]-"$slug".md; do
  [ ! -e "$old" ] || stop "같은 주소의 글이 이미 있습니다: $old"
done

file="_posts/$(date '+%Y-%m-%d')-$slug.md"
safe_title=$(printf '%s' "$title" | sed 's/\\/\\\\/g; s/"/\\"/g')

{
  printf -- '---\ntitle: "%s"\ndate: %s\ncategory: %s\n' "$safe_title" "$(date '+%Y-%m-%d %H:%M:%S %z')" "$category"
  [ -z "$subcategory" ] || printf 'subcategory: %s\n' "$subcategory"
  printf 'tags: []\n---\n\n\n'
} >"$file" || stop "파일을 만들지 못했습니다: $file"

echo "[완료] $file"
[ -n "$subcategory" ] || [ -z "$subs" ] || echo "하위 카테고리 없이 만들었습니다. 고를 수 있는 것: $subs"

# 윈도우에서는 Code.exe가 먼저 잡힐 수 있어서 명령줄용 bin/code를 씁니다.
editor=$(command -v code)
cli="$(dirname "$editor")/bin/code"
[ -x "$cli" ] && editor=$cli

if [ -z "$editor" ] || ! "$editor" -r -g "$file:$(wc -l <"$file" | tr -d ' ')"; then
  echo "VS Code로 열지 못했습니다. 위 파일을 직접 여세요."
fi

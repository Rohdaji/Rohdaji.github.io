#!/bin/sh
# 새 글 파일을 만들고 VS Code로 엽니다.
# 사용법: git new 글-주소 "글 제목" 카테고리

cd "$(dirname "$0")" || exit 1

stop() {
  echo "[중단] $1" >&2
  exit 1
}

# 한 줄에 "이름<탭>slug"씩 나열합니다. slug는 _posts 아래 폴더 이름입니다.
pairs=$(tr -d '\r' <_data/categories.yml | awk '
  /^- name:/ { sub(/^- name: */, ""); name = $0; next }
  /^  slug:/ { sub(/^  slug: */, ""); print name "\t" $0 }')
names=$(printf '%s\n' "$pairs" | awk -F '\t' '{ printf "%s(%s) ", $1, $2 }')

[ $# -eq 3 ] && [ -n "$2" ] ||
  stop "사용법: git new 글-주소 \"글 제목\" 카테고리  (제목은 따옴표로 감싸세요)
카테고리: $names"

slug=$1
title=$2
# 카테고리는 이름이나 slug 어느 쪽으로 적어도 됩니다.
folder=$(printf '%s\n' "$pairs" | awk -F '\t' -v want="$3" 'tolower($1) == tolower(want) || tolower($2) == tolower(want) { print $2; exit }')
[ -n "$folder" ] || stop "없는 카테고리입니다: $3
카테고리: $names"

printf '%s' "$slug" | LC_ALL=C grep -qE '^[a-z0-9]+(-[a-z0-9]+)*$' ||
  stop "글 주소에는 영어 소문자, 숫자, -만 쓸 수 있습니다. 예: opnsense-vlan"

# 날짜나 폴더가 달라도 글 주소가 같으면 사이트에서 겹칩니다.
for old in _posts/[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]-"$slug".md _posts/*/[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]-"$slug".md; do
  [ ! -e "$old" ] || stop "같은 주소의 글이 이미 있습니다: $old"
done

mkdir -p "_posts/$folder" || stop "폴더를 만들지 못했습니다: _posts/$folder"
file="_posts/$folder/$(date '+%Y-%m-%d')-$slug.md"
safe_title=$(printf '%s' "$title" | sed 's/\\/\\\\/g; s/"/\\"/g')

# 카테고리는 폴더로 정해지므로 적지 않습니다.
printf -- '---\ntitle: "%s"\ndate: %s\ntags: []\n---\n\n\n' "$safe_title" "$(date '+%Y-%m-%d %H:%M:%S %z')" >"$file" ||
  stop "파일을 만들지 못했습니다: $file"

echo "[완료] $file"

# 윈도우에서는 Code.exe가 먼저 잡힐 수 있어서 명령줄용 bin/code를 씁니다.
editor=$(command -v code)
cli="$(dirname "$editor")/bin/code"
[ -x "$cli" ] && editor=$cli

if [ -z "$editor" ] || ! "$editor" -r -g "$file:$(wc -l <"$file" | tr -d ' ')"; then
  echo "VS Code로 열지 못했습니다. 위 파일을 직접 여세요."
fi

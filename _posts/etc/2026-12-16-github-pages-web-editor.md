---
title: "[ETC] GitHub Pages 블로그에 웹 글쓰기 페이지 붙이기 (Sveltia CMS)"
date: 2026-12-16 19:10:00 +0900
tags: [Jekyll, GitHub Pages, CMS, Sveltia CMS]
---

이 블로그는 GitHub Pages(Jekyll)로 호스팅합니다. 글 파일 만들기(`new-post.sh`)와 올리기(`push.sh`)는 스크립트로 해뒀지만, 글은 여전히 VS Code에서 `**굵게**`, `## 제목`, `` `코드` `` 같은 마크다운 문법을 직접 쳐가며 써야 했습니다.

원했던 건 이것이었습니다.

1. **웹사이트에서 직접** 블로그 글을 쓰고
2. 티스토리나 노션처럼 **버튼으로 마크다운 서식**을 입히고
3. **저장 버튼 하나로** 블로그에 올리기

그래서 **`rohdaji.github.io/admin/`에서 글을 쓰고, 서식을 넣고, 저장까지 하는 페이지**를 붙였습니다. 서버는 따로 두지 않았습니다.

---

## 1. 어떤 방법이 있었나

처음엔 "글쓰기 서버를 따로 둬야 하나?"부터 고민했습니다. 정리해 보면 크게 네 가지입니다.

| 방법 | 예시 | 장점 | 단점 |
|---|---|---|---|
| Git 기반 CMS 붙이기 | Sveltia CMS, Decap CMS, Pages CMS, TinaCMS | 무료, 서버 없음, 지금 블로그 그대로 | 처음 설정 파일 작성 |
| Headless CMS 연동 | Notion + GitHub Actions | Notion에서 쓰는 편함 | 연동 설정이 번거로움 |
| 직접 서버 운영 | Ghost, WordPress + VPS | 기능이 가장 많음 | 비용, 보안 업데이트, 백업을 직접 관리 |
| 블로그 플랫폼 이전 | Velog, Tistory, Hashnode | 가장 편함 | 커스터마이징 불가 |

블로그 구조는 그대로 두고 싶었고, 필요한 건 **웹에서 쓰고 저장하는 편집 화면**뿐이었습니다. 그래서 편집 화면만 붙이는 **Git 기반 CMS**를 골랐습니다. 이런 CMS는 대부분 마크다운 본문을 서식 버튼이 있는 편집기로 보여주고, 저장할 때는 다시 마크다운 파일로 만들어 줍니다.

---

## 2. 서버가 없는데 권한은 괜찮나?

가장 먼저 든 걱정은 "`/admin` 페이지를 아무나 열면 아무나 글을 쓰는 거 아닌가?"였습니다.

결론은 **괜찮습니다.** Git 기반 CMS는 자체 계정이 없고, 글을 저장하는 것이 곧 **GitHub 저장소에 커밋하는 것**입니다.

* `/admin` 주소는 누구나 열 수 있습니다.
* 하지만 저장하려면 GitHub 인증이 필요합니다.
* **저장소에 쓰기 권한이 있는 계정이나 토큰**이 아니면 GitHub가 커밋을 거부합니다.

권한 관리를 GitHub가 대신 해주는 셈입니다. 오히려 WordPress처럼 서버를 직접 운영하면 관리자 비밀번호와 보안 패치를 직접 챙겨야 해서 신경 쓸 게 더 많습니다.

> 저장소 Settings → Collaborators에 다른 사람을 추가하지 않고, GitHub 계정에 2단계 인증을 켜두면 충분합니다.

---

## 3. 왜 Sveltia CMS인가

`rohdaji.github.io/admin/`처럼 **내 블로그 주소에서 바로 쓰는 것**이 목표였습니다. 도구마다 로그인 방식이 달랐습니다.

| 도구 | 글쓰기 주소 | 로그인 |
|---|---|---|
| **Sveltia CMS** | `내 블로그/admin` | GitHub 토큰 붙여넣기. **중계 서버 필요 없음** |
| Decap CMS | `내 블로그/admin` | GitHub 로그인 버튼을 쓰려면 OAuth 중계 서버(Cloudflare Worker, Netlify 등) 필요 |
| Pages CMS | `app.pagescms.org` | GitHub 로그인. 내 블로그 주소가 아님 |

GitHub Pages는 정적 파일만 올려주기 때문에 "GitHub로 로그인" 버튼에 필요한 OAuth 처리를 할 수 없습니다. Sveltia CMS는 **GitHub 토큰으로 바로 로그인**할 수 있어서 이 과정이 필요 없습니다. Decap CMS와 설정 형식이 거의 같다는 점도 좋았습니다.

가장 중요한 편집기도 조건에 맞았습니다. 본문 칸(`widget: markdown`)이 **서식 버튼이 있는 편집기**로 나오고, 저장하면 지금 글들과 같은 마크다운 파일로 커밋됩니다. 버튼으로 안 되는 부분은 마크다운 모드로 바꿔 직접 고칠 수도 있습니다.

---

## 4. 파일 구성

저장소에 `admin/` 폴더를 만들고 파일 두 개만 추가했습니다.

```text
admin/
├── index.html   # 글쓰기 페이지 (Sveltia CMS 불러오기)
└── config.yml   # 어떤 폴더에 어떤 형식으로 저장할지
```

### admin/index.html

```html
---
sitemap: false
---
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Rohdaji 글쓰기</title>
  </head>
  <body>
    <script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>
  </body>
</html>
```

* `sitemap: false`: `jekyll-sitemap`이 관리자 페이지를 사이트맵에 넣지 않게 합니다.
* `noindex`: 검색엔진에 노출되지 않게 합니다.
* 스크립트 한 줄이 같은 폴더의 `config.yml`을 읽어 글쓰기 화면을 만듭니다.

### admin/config.yml

이 블로그의 규칙에 맞춰야 했습니다.

* 카테고리는 `_posts/` 아래 **폴더**로 정해집니다. (`_posts/web/...` → WEB)
* 파일 이름은 `2026-12-16-글주소.md`이고, 주소는 `/blog/글주소/`가 됩니다.
* 앞머리(front matter)는 `title`, `date`, `tags`만 씁니다.

{% raw %}
```yaml
backend:
  name: github
  repo: Rohdaji/Rohdaji.github.io
  branch: main
  commit_messages:
    create: "글 추가: {{slug}}"
    update: "글 수정: {{slug}}"
    delete: "글 삭제: {{slug}}"
    uploadMedia: "이미지 추가: {{path}}"
    deleteMedia: "이미지 삭제: {{path}}"

# 저장하면 main에 바로 커밋 → GitHub Pages가 1~2분 뒤 반영
publish_mode: simple

# 업로드한 이미지 위치
media_folder: assets/images/posts
public_folder: /assets/images/posts

site_url: https://rohdaji.github.io

collections:
  - &post
    name: club-infra
    label: 동아리 내 보안 인프라 구축
    folder: _posts/club-infra
    create: true
    extension: md
    format: frontmatter
    # 파일 이름: 2026-12-16-글-주소.md
    slug: "{{year}}-{{month}}-{{day}}-{{fields.post_slug}}"
    summary: "{{title}}"
    sortable_fields: [date, title]
    fields:
      - label: 제목
        name: title
        widget: string
      - label: 글 주소 (영어)
        name: post_slug
        widget: string
        pattern: ['^[a-z0-9]+(-[a-z0-9]+)*$', "영어 소문자, 숫자, -만 쓸 수 있습니다."]
      - label: 날짜
        name: date
        widget: datetime
        format: "YYYY-MM-DD HH:mm:ss ZZ"
      - label: 태그
        name: tags
        widget: list
        required: false
        default: []
      - label: 본문
        name: body
        widget: markdown
  - <<: *post
    name: web
    label: WEB
    folder: _posts/web
  # ... 나머지 카테고리도 같은 방식
```
{% endraw %}

설정에서 신경 쓴 부분은 이렇습니다.

1. **카테고리마다 collection 하나**
   카테고리가 폴더로 정해지므로, 폴더마다 collection을 하나씩 만들었습니다. 글쓰기 화면 왼쪽에 카테고리 메뉴가 나오고, 메뉴를 고르고 쓰면 그 폴더에 저장됩니다.

2. **YAML 앵커(`&post`, `<<: *post`)로 중복 제거**
   모든 카테고리의 글 형식이 같아서, 첫 카테고리에 설정을 적고 나머지는 `<<: *post`로 물려받은 뒤 `name`, `label`, `folder`만 바꿨습니다. 처음에는 `_post_fields` 같은 최상위 키에 공통 설정을 따로 뒀는데, CMS가 모르는 최상위 키를 거부할 수 있어서 첫 collection 안으로 옮겼습니다.

3. **글 주소는 영어로 따로 입력**
   제목이 한글이라 제목으로 파일 이름을 자동으로 만들면 주소가 한글이 됩니다. 그래서 `글 주소 (영어)` 칸을 따로 두고, 파일 이름을 {% raw %}`{{year}}-{{month}}-{{day}}-{{fields.post_slug}}`{% endraw %}로 만들었습니다. 기존 `new-post.sh`와 같은 규칙입니다.
   이 값은 앞머리에 `post_slug`로 남지만 Jekyll은 모르는 키를 무시하므로 상관없습니다. 처음엔 필드 이름을 `url`로 하려 했는데, `url`은 Jekyll이 이미 쓰는 페이지 변수라서 피했습니다.

4. **날짜 형식 맞추기**
   기존 글은 `date: 2026-12-09 10:01:00 +0900` 형식입니다. `format: "YYYY-MM-DD HH:mm:ss ZZ"`로 같은 형식이 나오게 했습니다.

---

## 5. 로컬에서 확인

토큰 없이도 설정 파일을 제대로 읽는지는 확인할 수 있습니다. 저장소 폴더에서 간단한 서버를 띄우고 `http://127.0.0.1:8765/admin/`을 열었습니다.

```bash
python -m http.server 8765 --bind 127.0.0.1
```

설정에 문법 오류가 있으면 오류 메시지가 뜨는데, 로그인 화면(`GitHub로 로그인` / `액세스 토큰으로 로그인`)이 정상으로 나왔고 콘솔 오류도 없었습니다.

---

## 6. 토큰 발급과 로그인

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens** → Generate new token
2. **Repository access:** `Only select repositories` → `Rohdaji.github.io`만 선택
3. **Permissions:** `Contents` → **Read and write**
4. 만든 토큰을 복사해서 `https://rohdaji.github.io/admin/` → **액세스 토큰으로 로그인**에 붙여넣기

한 번 로그인하면 브라우저가 기억합니다. 토큰은 비밀번호와 같으니 다른 곳에 올리지 않습니다. 권한을 이 저장소 하나로만 좁혀 두면 혹시 유출돼도 피해가 이 저장소에서 끝납니다.

---

## 7. 쓰는 방법

1. `/admin/` 접속 → 왼쪽에서 카테고리 선택 → **새로 만들기**
2. 제목, 글 주소(영어), 태그 입력
3. 본문 작성: 글자를 고르고 편집기 위쪽 버튼으로 굵게, 제목, 목록, 링크, 인용, 코드 같은 서식을 넣음 → 저장할 때 마크다운 문법으로 바뀜
4. 이미지는 본문 편집기에서 바로 업로드 → `assets/images/posts/`에 저장되고 경로가 자동으로 들어감
5. **저장** → `main`에 `글 추가: ...` 커밋 → 1~2분 뒤 블로그에 반영

휴대폰 브라우저에서도 똑같이 쓸 수 있습니다.

---

## 8. 주의할 점

* **카테고리를 새로 만들 때는 네 곳을 같이 고칩니다.**
  이 글의 ETC 카테고리도 이렇게 추가했습니다.
  1. `_data/categories.yml`에 이름과 slug 추가
  2. `_config.yml`의 `defaults`에 폴더와 카테고리 이름 추가
  3. `admin/config.yml`의 `collections`에 `<<: *post`로 추가
  4. `_posts/slug/` 폴더 만들기
* **예전 글을 웹에서 수정할 때**도 `글 주소 (영어)` 칸이 필수라서 채우라고 나올 수 있습니다. 파일 이름에서 날짜 뒤 부분(예: `opnsense-vlan`)을 그대로 적으면 됩니다.
* **이미지 폴더 구조**: 기존 글은 이미지를 글마다 폴더로 나눴지만, 웹에서 올리는 이미지는 `assets/images/posts/`에 한꺼번에 저장됩니다.
* **본문에 {% raw %}`{{ }}`{% endraw %}가 들어가면** Jekyll이 Liquid 문법으로 처리해서 글이 깨질 수 있습니다. 위의 `config.yml` 예시처럼 이런 코드는 Liquid의 `raw` 태그로 감싸야 그대로 보입니다.

---

## 정리

* 서버 없이, 파일 두 개(`admin/index.html`, `admin/config.yml`)로 웹 글쓰기를 붙였습니다.
* 글쓰기 권한은 GitHub 토큰으로 막히므로 나만 쓸 수 있습니다.
* 이제 `/admin/`에서 **글 쓰기 → 버튼으로 마크다운 서식 넣기 → 저장**까지 웹사이트 안에서 끝납니다.
* VS Code나 git 명령 없이, 휴대폰 브라우저에서도 쓸 수 있습니다.

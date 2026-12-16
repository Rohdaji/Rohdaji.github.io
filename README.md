# Rohdaji.github.io

Jekyll로 만든 개인 포트폴리오 겸 기술 블로그입니다.

## 내용 수정

| 바꿀 내용 | 파일 |
|---|---|
| 이름, 한 줄 소개 | `_config.yml` |
| 소개, 외부 링크 | `_data/profile.yml` |
| 연혁 | `_data/timeline.yml` |
| 자격증, 교육 이수 | `_data/certifications.yml` |
| 프로젝트 | `_data/projects.yml` |
| 블로그 글 | `_posts/카테고리-폴더/연도-월-일-영문-제목.md` |
| 포인트 컬러 | `assets/css/site.css`의 `--accent` |

포인트 컬러를 바꿀 때는 `assets/images/favicon.svg`의 색도 함께 바꿉니다.

## 새 글 쓰기

VS Code에서 이 저장소 폴더를 열고 터미널에 입력합니다. `git new`를 처음 쓴다면 아래 [배포](#배포)의 등록 명령을 먼저 실행합니다.

```sh
git new 글-주소 "글 제목" 카테고리
```

글 주소에는 영어 소문자, 숫자, `-`만 씁니다. 카테고리는 `_data/categories.yml`의 이름(WEB 등)이나 slug(web 등)를 쓰고, 대소문자는 구분하지 않습니다. `_posts/slug` 폴더에 글 파일이 만들어지고 VS Code에서 열립니다.

카테고리는 글이 들어 있는 폴더로 정해지므로 글에 `category:`를 적지 않습니다. 다른 카테고리로 옮기려면 파일을 그 폴더로 옮기면 되고, 글 주소는 바뀌지 않습니다. 새 카테고리는 `_data/categories.yml`과 `_config.yml`의 `defaults`에 함께 추가합니다.

- 글 맨 위의 `tags: []`에 `tags: [OPNsense, VLAN]`처럼 태그를 적습니다.
- 엔터 한 번은 줄바꿈, 두 번은 새 문단입니다.
- 사진은 캡처한 뒤 `Ctrl+V`로 넣습니다. `assets/images/posts` 안의 글별 폴더에 저장됩니다.
- `Ctrl+K`를 누르고 손을 뗀 뒤 `V`를 누르면 미리보기가 열립니다.
- 쓰는 중인 글은 파일 맨 위에 `published: false`를 넣으면 사이트에 나오지 않습니다. 공개 저장소라면 GitHub에서는 보입니다.
- 코드에 `{{ }}`나 `{% %}`가 있으면 코드 블록 위아래를 `{% raw %}`와 `{% endraw %}`로 감쌉니다.

다 쓰면 저장하고 `git up "커밋 메시지"`로 올립니다. 이 글뿐 아니라 저장소의 모든 변경이 함께 올라갑니다.

## 로컬에서 보기

Ruby와 Bundler를 설치한 뒤 실행합니다.

```sh
bundle install
bundle exec jekyll serve
```

브라우저에서 http://localhost:4000 을 엽니다.

## 배포

저장소의 Settings > Pages에서 Source를 `Deploy from a branch`로, Branch를 `main`과 `/ (root)`로 설정합니다. 이후 `main`에 푸시하면 GitHub Pages가 자동으로 빌드합니다.

저장소를 새로 받았다면 아래 명령을 한 번 실행해 `git new`와 `git up`을 등록합니다.

```sh
git config alias.new '!sh ./new-post.sh'
git config alias.up '!sh ./push.sh'
```

이후에는 한 줄로 모든 변경을 커밋하고, 풀한 뒤 푸시합니다.

```sh
git up "커밋 메시지"
```

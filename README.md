# Rohdaji.github.io

Jekyll로 만든 개인 포트폴리오 겸 기술 블로그입니다.

## 내용 수정

| 바꿀 내용 | 파일 |
|---|---|
| 이름, 한 줄 소개 | `_config.yml` |
| 소개, 외부 링크 | `_data/profile.yml` |
| 수상 | `_data/awards.yml` |
| 프로젝트 | `_data/projects.yml` |
| 블로그 글 | `_posts/연도-월-일-영문-제목.md` |
| 포인트 컬러 | `assets/css/site.css`의 `--accent` |

포인트 컬러를 바꿀 때는 `assets/images/favicon.svg`의 색도 함께 바꿉니다.

## 로컬에서 보기

Ruby와 Bundler를 설치한 뒤 실행합니다.

```sh
bundle install
bundle exec jekyll serve
```

브라우저에서 http://localhost:4000 을 엽니다.

## 배포

저장소의 Settings > Pages에서 Source를 `Deploy from a branch`로, Branch를 `main`과 `/ (root)`로 설정합니다. 이후 `main`에 푸시하면 GitHub Pages가 자동으로 빌드합니다.

저장소를 새로 받았다면 아래 명령을 한 번 실행해 `git up`을 등록합니다.

```sh
git config alias.up '!sh ./push.sh'
```

이후에는 한 줄로 모든 변경을 커밋하고, 풀한 뒤 푸시합니다.

```sh
git up "커밋 메시지"
```

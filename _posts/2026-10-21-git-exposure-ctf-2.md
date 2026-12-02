---
title: "[WEB] .git 2"
date: 2026-10-21 14:13:27 +0900
category: Project
subcategory: SOTI CTF
tags: [Web, Git, CTF, Writeup]
---

지난 설명의 CTF 문제 라이트업 2

지난 포스팅은 수동으로 커밋을 복원하는 방식이라면

git-dumper 를 사용하면 손쉽게 자동으로 복구가 가능하다.

git-dumper는 .git 폴더 안의 파일들을 HTTP로 하나씩 받아서 로컬에 저장소를 다시 조립하는 도구이다.

서버 쪽에 .git 기능이 없어도 .git 파일을 정적으로 내려주기만 하면 동작한다.

해당 문제를 기준으로 단계별 설명을 진행하겠다.

1\. git 저장소는 파일 몇 개 + 객체 더미
HEAD 파일 : 현재 브랜치
refs/heads/master : 그 브랜치의 최신 커밋 해시
objects/xx/yyyy... : 실제 데이터, zlib 압축
index : 현재 작업 포더의 파일 목록 + 각 파일의 blob 해시
logs/HEAD : reflog(커밋 이력 목록) **\<- 문제에서는 비활성화**
paked-refs, objects/info/packs : 압축 팩 파일 정보 **\<- 문제에는 없음**

객체 경로는 해시 자체이다. 해시 xxyyyyyy... 는 objects/xx/yyyyyy... 에 있음

해시만 알면 URL 을 계산할 수 있다는 점이 dumper 의 핵심이다.

2\. 노출 확인
/.git/HEAD 를 받아서 ref:로 시작하는지 확인한다. ref:가 아니라면 git 저장소가 아니라고 판단하고 중지

3\. 디렉터리 리스팅 확인
/.git/ 요청을 통해 폴더 목록 페이지가 나오는지 확인 **\<- 문제에서는 디렉터리 리스팅 불가능**

4\. 잘 알려진 파일 이름 찍기
리스팅이 없으면 어떤 파일이 있는지 모르기에 git 저장소에 흔히 있는 경로를 미리 목록으로 가지고 있다가 전부 요청해봄
만약 200이면 내려받고 404면 넘어감 404 에러 보면 전부 없는 것

![git-dumper가 .git 경로의 파일을 차례로 요청하는 화면](/assets/images/posts/git-exposure-ctf-2/01.png)

5\. ref 찾기
받은 파일들 형태 문자열을 정규식으로 찾아서 그 ref 파일도 추가로 받는다. 브랜치 이름이 master 가 아니어도 HEAD 에 적혀 있다면 찾아냄

6\. 객체 추정(핵심)
출발점 해시 모으기
refs/heads/master 해시
index 파일 파싱

큐를 돌며 해시 하나하나 꺼내서 objects/xx/yyyy... 형태로 내려받고 zlib을 풀어서 종류별로 그 안의 해시를 다시 큐에 넣음

![master 브랜치부터 첫 커밋까지 해시를 따라가는 과정](/assets/images/posts/git-exposure-ctf-2/02.png)

*git-dumper 시 실제로 일어나는 일*

7\. 복원
다 받으면 로컬에서 git check . 을 실행해 최신 커밋 기준 파일들을 작업 폴더에 풀어놓음
덤프 직후 보이는 config.js는 플래그 없는 최신 버전이고 과거 거밋은 git log -p 나 git show로 직접 볼 수 있음

![git log로 config.js의 이전 변경 내용을 확인한 화면](/assets/images/posts/git-exposure-ctf-2/03.png)

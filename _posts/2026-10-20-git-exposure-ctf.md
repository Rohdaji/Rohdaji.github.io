---
title: "[WEB] .git"
date: 2026-10-20 01:15:13 +0900
---

오늘은 /.git을 이용한 CTF 문제 라이트업을 작성해보려고한다.

먼저 문제 시나리오는 개발자의 실수로 .git 파일을 웹 루트 경로에 올려놔서 url로 접근이 가능할때 이전 파일 커밋에는 데모 버전의 파일이 들어있고 그 안에있는 플래그를 찾아서 제출하는 기본적인 문제이다.<br>
(해당 시나리오는 어느 기업(기관) 취약점 점검 중 비슷한 사례를 발견해서 이번에 여는 CTF 문제에 접목 시킨 것이다.)

문제 인스턴스 발급 후 링크로 접속해보자

AWS에서 우분투 서버 빌려서 docker-whale 로 구축할것이라서 최대한 로컬에서도 비슷하게 작업을 진행했다<br>
WSL 환경에서 docker깔고 whale 플러그인 설치 후 CTFD 환경을 구축해놓은 상태고 문제도 올려놓았다.

**아직 css는 건들이지 않았다.. ㅎ**<br>
아무튼 참가자들은 인스턴스 접근하면 이런 페이지를 마주하게 될것이고 블랙박스 문제이기때문에 알아서 취약점을 찾아야한다.

![회원가입과 로그인 폼이 있는 demo 페이지](/assets/images/posts/git-exposure-ctf/01.png)

문제 제목 및 설명을 보고 유추할 수 있는것은 demo 즉 아직 개발중이라는것 또 git 을 처음 다루는 개발자라는것을 알 수 있다.<br>
디렉터리 리스팅을 막아놓았기때문에 **.git 만으로는 정보를 얻어낼 수 없다**

![.git 경로에서 not found 오류가 나온 화면](/assets/images/posts/git-exposure-ctf/02.png)

참가자들은 **.git/HEAD** 를 통해 어떤 브랜치에서 작업이 진행되었는지 확인 할 수 있다. <br>
.git/HAED를 URL에 추가하게 되면 HEAD 라는 제목으로 파일이 하나 다운로드된다.

서버는 파일을 내려줄 때 어떤 종류인지를 파일 확장자로 판단하는데,<br>
**HEAD는 확장자가 없어** 종류를 몰라 기본값인 **Content-Type:application/octet-stream** 으로 응답을 준게된다.<br>
application/octet-stream은 그냥 **바이너리 덩어리라는 뜻**이라서 브라우저는 화면에 랜더링 할 수 없는 파일이라고 판단하고 다운로드 해버린다.

![HEAD 파일 다운로드가 차단됐다는 브라우저 알림](/assets/images/posts/git-exposure-ctf/03.png)

여기까지가 참가자들이 브라우저에서 확인하고 어떤식으로 문제를 풀어야하는지 감을 잡는 부분이라고생각한다,

**제작자인 본인은 이제 CLI 환경에서 진행해 가시성을 높여 작성하겠다.**

url 뒤 .git/HEAD를 통해 현재 저장소가 활성화되어 있는 브랜치가 master 브랜치라는 것을 알 수 있다.

![curl로 .git/HEAD를 요청해 master 브랜치를 확인한 화면](/assets/images/posts/git-exposure-ctf/04.png)

해당 경로로 이동하여 master 브랜치의 가장 최신 커밋이 가리키고 있는 커밋 해시 값을 확인할 수 있다.<br>
**05730e526012c40fef1023560a0534fb15b309fb** 이 git 커밋 해시는 내부적으로 오브젝트 데이터베이스에 저장되는 경로와 파일명을 결정하는 구조로 앞의 2글자는 디렉터리 이름, 뒤에 38글자는 해당 폴더 속 파일 이름이다.<br>
**05 : 오브젝트 디렉터리 속 폴더 이름**<br>
**730e526012c40fef1023560a0534fb15b309fb : 해당 폴더 속 파일 이름**

![curl로 master 브랜치의 최신 커밋 해시를 확인한 화면](/assets/images/posts/git-exposure-ctf/05.png)

해당 구조를 이해했다면 최신 커밋을 복구해보자<br>
해당 명령어를 통해 해당 커밋을 가져와 로컬 pc에 commit1.z 파일로 저장했다.<br>
**git은 커밋, 파일 등의 데이터를 그대로 저장하지않고 zlib 알고리즘으로 압축하여 바이너리 형태로 .git/object/ 폴더에 보관하므로 다운로드한 commit.z 파일 역시 압축된 형태의 데이터이다.**

![최신 커밋 객체를 commit1.z로 저장하는 명령어](/assets/images/posts/git-exposure-ctf/06.png)

다운로드 한 파일을 압축해제하여 확인해보자<br>
파이썬 zlib 모듈로 압축 해제하여 내부 Raw 데이터를 확인하였다. 내부 데이터가 의미하는 바는 다음과 같다.<br>
commit223<br>
tree e0424d8a4a95a3ed7e7614fbaa09a9e7401b8c8e - 커밋 시점에 프로젝트 폴더가 어떤 파일 구조를 가지고 있는지 <br>
**parent 5a8e6c55c16095fadfae054862c163c08ee9e2ac - 바로 이전 커밋의 해시값**<br>
author demo \<dev@demo.local\> 1704153600 +0900 - 작성자 정보 및 작업 시간 <br>
committer demo \<dev@demo.local\> 1704153600 +0900 - 작성자 정보 및 작업 시간<br>
**chore: move secret out of source - 비밀정보를 소스코드 밖으로 옮겼다라는 커밋 메세지 \< 이부분이 문제의 힌트**<br>
현재 버전에서는 비밀정보가 소스코드 밖으로 옮겨졌다라는것&nbsp; == 이전 버전을 뒤지면 소스코드에 중요정보가 있을것

![commit1.z의 압축을 풀어 커밋 내용을 확인한 화면](/assets/images/posts/git-exposure-ctf/07.png)

알아낸 이전버전의 커밋 해시값을 가지고 똑같이 한번더 분석을 진행해보자<br>
parent 5a8e6c55c16095fadfae054862c163c08ee9e2ac<br>
마찬가지로 이전 커밋을 가져와 압축파일 형태로 로컬 pc 에 저장했다.

![이전 커밋 객체를 parent1.z로 저장하는 명령어](/assets/images/posts/git-exposure-ctf/08.png)

마찬가지로 압축을 풀어 확인해보았다<br>
출력결과에 parent가 없는것을 보니 이 커밋은 이 저장소의 맨 처음 만들어진 최초의 커밋이라는것을 알 수 있다.<br>
그렇다면 tree 부분을 주목해봐야한다.<br>
이전 프로젝트의 폴더의 전체 파일 구조와 목록을 담고있기 때문에 tree 부분을 분석한다면 FLAG 값을 얻을 수 있을 것이다.<br>
commit 159<br>
**tree 40ca874433658461ff62bae7924fd3537a8b43f2** \- 커밋 시점에 프로젝트 폴더가 어떤 파일 구조를 가지고 있는지<br>
author demo \<dev@demo.local\> 1704153600 +0900 - 작성자 정보 및 작업 시간 <br>
committer demo \<dev@demo.local\> 1704153600 +0900 - 작성자 정보 및 작업 시간

![parent1.z의 압축을 풀어 최초 커밋을 확인한 화면](/assets/images/posts/git-exposure-ctf/09.png)

마찬가지로 tree 해시 값으로 압축 파일을 만들어 로컬 pc 에 저장했다.

![tree 객체를 tree1.z로 저장하는 명령어](/assets/images/posts/git-exposure-ctf/10.png)

우리가 tree 를 분석하기 전 알아야하는것은 tree객체는 바이너리 파일로 되어있어 decode가 먹지 않는다는것과 특정 반복 패턴으로 이루어져있다는것이다.<br>
\<Mode\>\<공백\>\<Filename\>\<null바이트\>\<Object-hash\> 이런 형태가 폴더 안에 들어있는 파일 갯수만큼 연속적으로 쭉 기록되어있다.<br>
그러므로 이 규칙에 맞춰 파싱을 해야 안에 어떤 파일들이 들어있는지 정확하게 읽어 낼 수 있다는것이다.<br>
압축을 풀어서 바이너리 파일을 읽어보면 구분은 할 수있지만 굉장히 조잡한것을 알 수 있다.

![압축을 푼 tree1.z의 바이너리 데이터](/assets/images/posts/git-exposure-ctf/11.png)

파이썬을 통해 tree1.z 파일을 읽어 디코드 및 구분까지 해볼것이다.&nbsp; <br>
해당 코드에 대해 간단한 설명을 하자면<br>
1\. 트리 오브젝트 맨 앞에는 tree\[크기\]\\0 형태의 헤더가 있는데 첫번째 널바이트 위치를 찾고 바로 그 다음부터 진짜 파일 목록 데이터만 잘라낸다.<br>
2\. \<Mode\> 와 파일이름 사이에 있는 공백 위치를 찾는다<br>
3\. \<Filename\>이 끝나는 지점인 널바이트 위치를 찾는다<br>
4\. \<Mode\>를 문자열로 추출한다<br>
5\. \<Filename\>을 문자열로 추출한다<br>
6\. 널 바이트 바로 뒤부터 정확히 20바이트 짜리 바이너리 해시를 읽어와서 우리가 보는 40자리 16진수문자열로 변환한다.<br>
7\. 다음 파일 항복의 시작점으로 인덱스를 이동한다.

```python
import zlib
raw = zlib.decompress(open('tree1.z','rb').read())
body = raw[raw.index(b'\0')+1:]
i=0
while i < len(body):
    sp=body.index(b' ',i); z=body.index(b'\0',sp)
    mode=body[i:sp].decode(); name=body[sp+1:z].decode(); sha=body[z+1:z+21].hex()
    print(mode, name, sha); i=z+21
```

해당 코드로부터 얻은 tree 내부 파일 구조이다.<br>
우리는 해당 파일을 저장하고 디코딩 해 파일 내부를 확인하고 FLAG를 찾을 수 있다.

![파이썬으로 분석한 tree의 파일 목록과 해시](/assets/images/posts/git-exposure-ctf/12.png)

![config.js 객체를 config1.z로 저장하는 명령어](/assets/images/posts/git-exposure-ctf/13.png)

config.js 파일을 저장 후 디코딩 하여 내부를 확인하였고 FLAG를 찾았다

![config1.z의 압축을 풀어 플래그를 찾은 화면](/assets/images/posts/git-exposure-ctf/14.png)

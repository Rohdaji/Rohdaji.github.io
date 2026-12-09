---
title: "[Wazuh] Wazuh server 세팅"
date: 2026-12-09 16:09:20 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: []
---

<h1>Wazuh 4.14 서버 설치 가이드 (Ubuntu, all-in-one)</h1>

Wazuh는 오픈소스 보안 모니터링 플랫폼(SIEM + XDR)이다.
감시할 PC에 설치하는 Agent와 이를 받아 터리하는 중앙 구성요소 세 개로 이루어진다.

| 구성요소 | 하는 일 |
| --- | --- |
| Wazuh agent | 감시 대상 PC·서버에 설치. 로그, 파일 변경, 보안 설정 상태를 수집해 server로 보냄 |
| Wazuh server | agent가 보낸 이벤트를 해석하고 규칙과 비교해 알림(alert)을 만듦. Filebeat로 결과를 indexer에 넘김 |
| Wazuh indexer | 알림과 이벤트를 저장하고 검색할 수 있게 색인 (OpenSearch 기반) |
| Wazuh dashboard | 웹 화면. indexer의 데이터를 보여주고 server API로 상태를 조회 |

이 글에서는 중앙 구성요소 세 개를 서버 한대에 모두 올리는 All-in-one 구성을 만든다.
agent 100대 이하 라면 이 구성을 권장한다.

1.준비
```text
인터넷이 되는 64비트 CPU 4코어, RAM 최소 8기가, SSD 50GB인 Ubuntu 서버 한 대
```

```text 사용하는 포트
Wazuh 구성요소끼리, 그리고 에이전트와 서버가 통신할 때 쓰는 기본 포트다. all-in-one에서는 9200과 9300~9400이 서버 내부에서만 쓰이므로 밖에 열 필요가 없다.

| 구성요소 | 포트 | 프로토콜 | 용도 | 외부 개방 |
| --- | --- | --- | --- | --- |
| Wazuh server | 1514 | TCP | 에이전트가 이벤트를 보내는 연결 | 필요 |
| Wazuh server | 1515 | TCP | 에이전트 등록(enrollment) | 필요 |
| Wazuh server | 55000 | TCP | Wazuh server REST API | 필요할 때만 |
| Wazuh server | 514 | UDP/TCP | syslog 수집 (기본 꺼짐) | 쓸 때만 |
| Wazuh server | 1516 | TCP | server 클러스터 통신 | 불필요(단일 노드) |
| Wazuh indexer | 9200 | TCP | indexer REST API | 불필요(내부) |
| Wazuh indexer | 9300~9400 | TCP | indexer 클러스터 통신 | 불필요(단일 노드) |
| Wazuh dashboard | 443 | TCP | 웹 대시보드 | 필요 |
```

2.설치 전 서버 점검

2-1. OS와 아키텍처 확인
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image.png)
```bash
cat /etc/os-release | grep -E '^(NAME|VERSION)='
uname -m
```

2-2. CPU, 메모리, 디스크 확인
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-1.png)
```bash
nproc
free -h
df -h /
```

2-3. 네트워크와 시간 확인
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-2.png)
```bash
ip -br a
ping -c 3 packages.wazuh.com
timedatectl
시간이 맞지않으면 sudo timedatectl set-timezone Asia/Seoul 로 맞추기
```

2-4. 패키지 최신화 및 설치
```bash
sudo apt update
sudo apt install -y curl
```

3.Wazuh 설치(공식문서의 Quickstart 명령대로)
3-1. tmux안에서 실행하기(선택 사항)
SSH로 접속해 명령을 실행했을 때 노트북 인터넷이 끊겨 설치가 중간에 멈추는 것을 방지하기 위해 tmux에서 세션을 열어 설치를 진행
```bash
sudo apt install -y tmux
tmux new -s wazuh
mkdir -p ~/wazuh && cd ~/wazuh
curl -sO https://packages.wazuh.com/4.14/wazuh-install.sh && sudo bash ./wazuh-install.sh -a

#ctrl + b , d로 tmux 세션에서 빠져나올 수 있고 다시 tmux 세션에 들어갈때는 tmux attach -t wazuh
```
3-2. 설치 완료 후 결과
설치 결과는 다음과 같다.
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-3.png)

<hr>

4.설치 확인
추가로 구성요소가 제대로 돌고 서로 연결되었는지 확인해야한다.
먼저 확인에 쓸 비밀번호를 확인한다. 모든 계정 비밀번호는 설치 폴더의 wazuh-isntall-files.war 안 wazuh-passwords.txt에 있다. admin과 wazuh의 비밀번호를 적어두자
```bash
cd ~/wazuh
sudo tar -O -xvf wazuh-install-files.tar wazuh-install-files/wazuh-passwords.txt
```
<hr>

4-1. 서비스 4개 상태 확인
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-4.png)
```bash
sudo systemctl is-active wazuh-indexe
sudo systemctl is-active wazuh-manager 
sudo systemctl is-active filebeat 
sudo systemctl is-active wazuh-dashboard
```

<hr>

4-2. Wazuh server 내부 프로세스
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-5.png)
```bash
sudo /var/ossec/bin/wazuh-control status
```
<hr>

4-3. Wazuh Indexer 응답
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-6.png)
```bash
curl -k -u admin:<ADMIN_PASSWORD> https://127.0.0.1:9200
#cluster_name, version 등이 들어간 JSON 확인 가능
curl -k -u admin:<ADMIN_PASSWORD> https://127.0.0.1:9200/_cat/nodes?v
#노드 목록을 표로 보여줌, node-1이 한 줄 나오면 정상
```

4-4. Filebeat와 Indexer 연결
Filebeat가 Indexer에 접속해 TLS 핸드셰이크와 로그인까지 시험, 각 줄 끝이 "OK" 고 마지막에 Indexer version이 나오면 정상
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-7.png)
```bash
sudo filebeat test output
```

4-5. Wazuh server API
```bash
#API 사용자 Wazuh로 로그인해 인증 토큰(JWT)을 받고, TOKEN 변수에 저장한다.
TOKEN=$(curl -s -k -u wazuh:<API_PASSWORD> -X POST "https://127.0.0.1:55000/security/user/authenticate?raw=true")
#받은 토큰을 Authorization: Bearer 헤더에 넣어 API 기본 정보를 요청한다.
curl -s -k -X GET "https://127.0.0.1:55000/" -H "Authorization: Bearer $TOKEN"
```

<hr>

4-6. 오픈 포트 확인
```bash
sudo ss -tlnp | grep -E ':(443|1514|1515|9200|55000)\b'
```

5.대시보드 접속과 비밀번호 관리

5-1. 대시보드 접속
서버와 같은 네트워크에 있는 PC의 브라우저에서 또는 각 환경에 맞게 접속.
https://<서버 IP> 443포트만 열려있기 때문에 https:// 로 접속해야한다.
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-9.png)

5-2 비밀번호 변경
설치 되는 과정에서 Indexer, API 계정을 함께 만들고 그 밖에 Kibanaro, logstash 등 같은 Indexer 내장 계정도 함께 만들어진다. 이 계정들의 비밀번호는 반드시 wazuh-passwords-tool.sh 로 바꿔야한다.
```bash
#8~64자, 대문자,소문자,숫자,특수문자(.*+?- 중 하나)를 각각 하나씩 포함해야한다.
sudo bash wazuh-passwords-tool.sh -u admin -p '<바꿀 새 비밀번호>'
sudo bash wazuh-passwords-tool.sh -A -u wazuh -p '<바꿀 새 비밀번호>' -au wazuh -ap '현재wazuh비밀번호'
#재시작 후 바뀐 비밀번호로 대시보드 로그인해보기
sudo systemctl restart wazuh-manager filebeat wazuh-dashboard
```

6.설치 후 할일

6-1 Wazuh 저장소 비활성화(자동 업그레이드 방지, 공식 문서에서 추천)
설지 매니저는 서버에 Wazuh apt 저장소를 등록해 주는데, 그대로 두면 나중에 apt upgrade를 할 때 Wazuh 구성요소가 제 각각 새 버전으로 올라가 환경이 깨질 수 있음.
```bash
sudo sed -i "s/^deb /#deb /" /etc/apt/sources.list.d/wazuh.list
sudo apt update
```

6-2. 서버 방화벽 포트 열기
```bash
#inactive : 방화벽 다운 상대 = 모든 포트 열려있음
sudo ufw status
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 443/tcp     # 대시보드
sudo ufw allow 1514/tcp    # 에이전트 이벤트 전송
sudo ufw allow 1515/tcp    # 에이전트 등록
sudo ufw enable
sudo ufw status numbered
#• 대시보드를 특정 대역에서만 열려면 sudo ufw allow from 192.168.10.0/24 to any port 443 proto tcp처럼 출발지를 지정한다(대역은 자기 망에 맞게).
```

6-3.백업

./wazuh/wazuh-install-files.tar : 모든 비밀번호와 인증서 개인키가 들어있어 서버 밖에 안전한 곳에 따로 보관하는것이 좋다.
/var/ossec/etc/ossec.conf: Wazuh server 주 설정 파일. 수정하기 전에 복사본을 만들어 둔다.
![alt text](/assets/images/posts/2026-12-09-wazuh-server-setup/image-11.png)
```bash
sudo cp /var/ossec/etc/ossec.conf /var/ossec/etc/ossec.conf.bak.$(date +%F)
```

7.로그 위치와 삭제

7-1. 로그위치
### 로그 위치
| 로그 | 위치 | 보는 법 |
| --- | --- | --- |
| 설치 도우미 | `/var/log/wazuh-install.log` | `sudo tail -n 100 /var/log/wazuh-install.log` |
| Wazuh server | `/var/ossec/logs/ossec.log` | `sudo tail -f /var/ossec/logs/ossec.log` |
| Wazuh indexer | `/var/log/wazuh-indexer/wazuh-cluster.log` | `sudo tail -n 100 /var/log/wazuh-indexer/wazuh-cluster.log` |
| Wazuh dashboard | systemd 저널 | `sudo journalctl -u wazuh-dashboard -n 100 --no-pager` |
| Filebeat | systemd 저널 | `sudo journalctl -u filebeat -n 100 --no-pager` |


7-2.완전히 삭제
```bash
cd ~/wazuh
sudo bash wazuh-install.sh --uninstall
rm -f ~/wazuh/wazuh-install-files.tar
```



---
title: "네트워크 보안 실습 최종본3"
date: 2026-12-08 13:31:52 +0900
category: Class
subcategory: 네트워크 보안 실습
tags: []
---

**구성변경**
**1.미러링 전용 포트를 하나 만들어서 IDS의 통신포트랑 분리할 것.**
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image.png)

IDS 인터페이스 매핑
e0 → enp0s3 (NAT, 인터넷/apt용)
e1 → enp0s8 (통신용, IP 할당)
e2 → enp0s9 (미러링 수신, IP 없음)

이더넷 스위치 설정 변경
```bash
enable
configure terminal
no monitor session 1
monitor session 1 source interface fastethernet 1/0 - 2
monitor session 1 destination interface fastethernet 1/15
end
write memory
show monitor session 1
```
IDS enp0s9(미러링 포트) set up 해주기
```bash
sudo ip link set enp0s9 up
```

Kali에서 공격하고 방화벽 로그 확인 및 Snort로 탐지하고 대시보드에서 확인하기

1.snort 설치하기 및 버전 확인
설치중 HOME_NET은 DMZ 대역대를 입력
```bash
sudo apt update
sudo apt -y install snort
snort -v
```
2.디렉터리 확인
```bash
ls /etc/snort/            # snort.conf, rules
ls /etc/snort/rules/      # local.rules 
sudo mkdir -p /var/log/snort
```

3.snort.conf 수정
!$HOME_NET은 "HOME_NET이 아닌 전부"라는 뜻인데, HOME_NET이 any면 !any(=아무것도 없음)가 되어 Snort가 금지한다. 짝을 맞춰야 한다.
```bash
sudo nano /etc/snort/snort.conf
ipvar HOME_NET 172.16.0.0/24
ipvar EXTERNAL_NET !$HOME_NET
var RULE_PATH /etc/snort/rules
```

4.탐지 규칙(local.rules)
```text
SSH Brute Force : alert tcp any any -> $HOME_NET 22 (msg:"SSH BRUTE FORCE DETECTED"; flags:S; detection_filter:track by_src, count 10, seconds 60; sid:1000022; rev:1;)
FTP Brute Force : alert tcp any any -> $HOME_NET 21 (msg:"FTP BRUTE FORCE DETECTED"; detection_filter:track by_src, count 3, seconds 60; sid:1000021; rev:1;)
Port SCAN : alert tcp any any -> $HOME_NET any (msg:"Nmap SYN Scan Detected"; flags:S; detection_filter:track by_src, count 15, seconds 5; sid:1000002; rev:1;)
SQL 인젝션 탐지 : alert tcp any any -> $HOME_NET 80 (msg:"SQL Injection - UNION"; content:"union"; nocase; sid:1000100; rev:1;)
alert tcp any any -> $HOME_NET 80 (msg:"SQL Injection - OR 1=1"; content:"or 1=1"; nocase; sid:1000101; rev:1;)
```

5.실행
```bash
sudo snort -T -c /etc/snort/snort.conf -i enp0s9 (문법 검사)
sudo snort -i enp0s9 -c /etc/snort/snort.conf -A full -l /var/log/snort (탐지 모드 실행)
```

6.대시보드 구성
```bash
# SSH 무차별 대입
hydra -l master -P /tmp/pass.txt -t 4 ssh://200.200.200.1
```

6-1. 패키지 설치

```bash
sudo apt update
sudo apt install -y python3 python3-pip python3-venv python3-dev build-essential
python3 --version
pip3 --version
```

6-2. 작업 디렉터리 및 가상환경 생성
```bash
mkdir -p /home/master/projects
mkdir -p /home/master/venvs
python3 -m venv /home/master/venvs/mysite
```

6-3.가상환경 활성화 및 패키지 설치
```bash
source /home/master/venvs/mysite/bin/activate
pip install --upgrade pip
pip install flask gunicorn
```

6-4.권한 설정
```bash
sudo chown -R master:master /home/master/projects
sudo chown -R master:master /home/master/venvs
```

6-5.Flask 애플리케이션
```text
/home/master/projects/app.py 작성. alert 파일을 파싱해 공격 유형별 집계, 출발지 IP 순위, 심각도(HIGH/MEDIUM/LOW) 분류, 실시간 이벤트 로그를 표시한다. (전체 코드는 별첨)
핵심 동작:
/var/log/snort/alert 파일을 읽어 정규식으로 탐지 내역 추출
5초마다 자동 새로고침으로 실시간 갱신
공격 유형에 따라 심각도 자동 분류 (BRUTE/SQL → HIGH, SCAN → MEDIUM 등)s
```

6-6.실행
```bash
sudo chmod -R +r /var/log/snort/
source /home/master/venvs/mysite/bin/activate
cd /home/master/projects
python3 app.py
```

6-7.연동하기
```text
대시보드가 데이터를 읽으려면 Snort를 파일 기록 모드로 실행해야함
-A console(화면 출력)만 쓰면 파일에 기록되지 않아 대시보드에 표시되지 않는다. 반드시 -A full + -l /var/log/snort 사용.
```
```bash
sudo snort -i enp0s9 -c /etc/snort/snort.conf -A full -l /var/log/snort 
```

7.Sophos WAF
```text
7-1. Real Webserver (실제 웹서버 등록)
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-8.png)
Webserver Protection → Web Application Firewall → Real Webservers → New
Name: mainserver-web
Host: mainserver
Type: Plaintext (HTTP)
Port: 80

7-2. Firewall Profile (공격 차단 규칙)
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-7.png)
Firewall Profiles → New
Name: waf-profile
Mode: Reject
Common Threats Filter: 체크

7-3. Virtual Webserver (외부 접속 입구)
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-6.png)
Virtual Webservers → New
Name: vhost-main
Interface: External
Type: Plaintext (HTTP), Port 80
Domains: 200.200.200.1 (outside)
Real Webservers: mainserver-web
Firewall Profile: waf-profile

7-4. 기존 DNAT 비활성화 (중요)
DNAT 80번을 비활성화 하지않으면 WAF를 거치지않고 서버로 다이렉트로 요청이 가기때문에 꼭 비활성화를 해야함
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-5.png)
```
7-5.방화벽 WAF log
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-4.png)

최종망구성, 탐지 대시보드
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-2.png)
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-3.png)
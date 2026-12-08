---
title: "네트워크 보안 실습 최종본3"
date: 2026-12-08 13:31:52 +0900
category: Class
subcategory: 네트워크 보안 실습
tags: []
---

**구성변경**
**1.미러링 전용 포트를 하나 만들어서 IDS의 통신포트랑 분리할 것.**
**2.IDS에서 탐지한 공격을 webserver로 보내서 webserver의 대시보드에서 확인할 것.**
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image.png)

IDS 인터페이스 매핑 (GNS3 어댑터 순서 → 리눅스 이름):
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
alert tcp any any -> $HOME_NET 22 (msg:"SSH BRUTE FORCE DETECTED"; flags:S; detection_filter:track by_src, count 10, seconds 60; sid:1000022; rev:1;)

5.실행
```bash
sudo snort -T -c /etc/snort/snort.conf -i enp0s9 (문법 검사)
sudo snort -i enp0s9 -c /etc/snort/snort.conf -A full -l /var/log/snort (탐지 모드 실행)
```

6.공격 및 탐지
```bash
# SSH 무차별 대입
hydra -l master -P /tmp/pass.txt -t 4 ssh://200.200.200.1
```

6-1 대시보드에서 탐지하기
```bash
cd /home/master/venvs/mysite
source /bin/activate
python app.py
```

3. 설정
3-1. Real Webserver (실제 웹서버 등록)

Webserver Protection → Web Application Firewall → Real Webservers → New

Name: mainserver-web
Host: mainserver (172.16.0.2)
Type: Plaintext (HTTP)
Port: 80
3-2. Firewall Profile (공격 차단 규칙)

→ Firewall Profiles → New

Name: waf-profile
Mode: Reject (차단) — 초기 테스트는 Monitor(탐지만)로 시작 후 전환 권장
Common Threats Filter: 체크 (SQL 인젝션·XSS 등 차단의 핵심)
Rigidity: Medium (High는 정상 요청도 오탐 가능)
3-3. Virtual Webserver (외부 접속 입구)

→ Virtual Webservers → New

Name: vhost-main
Interface: External
Type: Plaintext (HTTP), Port 80
Domains: www.victim.kr, victim.kr
Real Webservers: mainserver-web 선택
Firewall Profile: waf-profile 선택
3-4. 기존 DNAT 비활성화 (중요)


최종망구성
![alt text](/assets/images/posts/2026-12-08-network-security-final3/image-1.png)
---
title: "[Wazuh] OPNsense ssh, https 로그인 실패 탐지하기"
date: 2026-12-15 17:15:55 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: []
---

## ssh 접속, WEB GUI 접속 로그인 실패에 대해 Wazuh server에서 탐지를 하려고한다. Wazuh server에 localrule을 추가

## 0.로그인 실패로그와 N회 실패해 차단로그

| 구분 | 로그인 실패 로그 | 방화벽 차단 로그 |
|---|---|---|
| 적히는 파일 | `/var/log/audit/audit_날짜.log` | `/var/log/filter/filter_날짜.log` |
| 프로그램 이름 | `audit` | `filterlog` |
| Wazuh Agent Applications 항목 | audit | firewall |
| 서버 디코더 | `solaris_bsm` (Solaris 로그로 **잘못 인식**) | `pf` (pfSense/OPNsense용, **정확히 인식**) |
| 추출되는 값 | 없음 (IP·사용자 추출 안 됨) | `srcip`, `dstip`, `dstport`, `action` 등 |
| 걸리는 룰 | 6100 (레벨 0, 알림 없음) | 87701 → 반복 시 87702 (레벨 10) |
| 대시보드 알림 | ❌ 기본 룰로는 안 뜸 → **커스텀 룰 필요** | ✅ 기본 룰로 바로 뜸 |


**[룰 설정 전]**

## 결론부터 말하자면 룰 설정을 하지않으면 로그 디코딩 과정에 프로그램 이름이 audit 이면 Solaris 감사 로그" 로 보는 게 있어서 OPNsense의 audit를 Solaris 로그로 착각하고, 해당 로그는 레벨 0이라 대시보드에 뜨지 않음

## 1. WEB GUI 로그인 실패 로그 꺼내기
로그인 실패 로그는 /var/log/audit/audit_오늘날짜.log 파일에 한 줄씩 쌓임
```bash
grep "authentication error" /var/log/audit/audit_20261215.log | tail -5
```
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-2.png)
_audit 로그에 남은 웹 GUI 로그인 실패 기록_

---

## 2. agent는 opnsense.syslog.log 를 읽음
audit 파일과 같은 내용이 syslog를 통해 해당 파일에 복사가 됨
```bash
grep "authentication error" /var/ossec/logs/opnsense_syslog.log | tail -5
#실시간으로 복사되는 거 보기
tail -f /var/ossec/logs/opnsense_syslog.log
```
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-1.png)
_audit 로그에 남은 실패기록이 opnsense.syslog.log에도 복사된 모습_

---

## 3. 서버에서 해당 로그를 어떻게 디코딩하는지 확인
로그는 정상적으로 들어왔지만, Solaris 로그로 착각해서 값도 안 뽑고 레벨0으로 버려지는 상태
```bash
sudo /var/ossec/bin/wazuh-logtest
#서버가 받은 로그인 실패 로그 한 줄 넣기
Dec 15 17:21:06 OPNsense.internal audit[39353]: /index.php: Web GUI authentication error for 'root' from 192.168.0.2
```

#결과
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-3.png)

- Phase 1 : 로그 머리 부븐을 정상적으로 쪼갬, 프로그램 이름 = Audit
- Phase 2 : audit 이름 때문에 Solaris 감사 로그 디코더가 잡음, 그 밑에 scrip, dstuuser 같은 값이 하나도 없어 -> IP, 사용자 추출이 안 됨
- Phase 3 : Solaris 로그를 묶기만 하는 룰 레벨 0
- 추가로 맨 밑에 Alert to be generated. 가 없음 : 대시보드에 안뜸

## 4. 커스텀 디코더를 추가해 audit 로그를 로그인 실패 로그로 디코딩
```bash
sudo nano /var/ossec/etc/decoders/local_decoder.xml
#기본 설정 밑에 붙혀넣기
<!-- OPNsense Web GUI 로그인 실패: solaris_bsm 으로 잘못 잡히므로 그 자식으로 붙여서 값 추출 -->
<decoder name="opnsense-webgui-auth">
  <parent>solaris_bsm</parent>
  <prematch>Web GUI authentication error for</prematch>
  <regex type="pcre2">for \W(\w+)\W from (\S+)</regex>
  <order>user, srcip</order>
</decoder>
#문법 검사 후 재시작
sudo /var/ossec/bin/wazuh-analysisd -t
sudo systemctl restart wazuh-manager
```
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-5.png)

---

## 5. 서버에서 해당 로그를 어떻게 디코딩하는지 확인2
Solaris 디코더에 잡힌 로그들 중, dstuser(user), srcip(IP)을 뽑아냈고, 아직 룰을 추가하지않아서 레벨과 알림은 뜨지않음
```bash
sudo /var/ossec/bin/wazuh-logtest
#서버가 받은 로그인 실패 로그 한 줄 넣기
Dec 15 17:21:06 OPNsense.internal audit[39353]: /index.php: Web GUI authentication error for 'root' from 192.168.0.2
```

#결과
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-6.png)

- Phase 1 : 로그 머리 부븐을 정상적으로 쪼갬, 프로그램 이름 = Audit
- Phase 2 : 커스텀 디코더가 동작해 Solaris의 자식으로 붙어서 사용자와 IP를 뽑아냄. (user로 지정한 칸이 Wazuh에서는 dstuser로 저장)
- Phase 3 : Solaris 로그를 묶기만 하는 룰 레벨 0
- 추가로 맨 밑에 Alert to be generated. 가 없음 : 대시보드에 안뜸

## 6. 탐지 룰 추가
로그를 읽은 것(디코터)는 해결했고, 판단하는 룰 세팅하면 됨
```bash
sudo nano /var/ossec/etc/rules/local_rules.xml
#기존 룰 밑에 해당 룰 추가
<group name="opnsense,">
  <rule id="100100" level="5">
    <if_sid>6100</if_sid>
    <match>Web GUI authentication error</match>
    <description>OPNsense Web GUI login failed: user $(dstuser) from $(srcip)</description>
    <group>authentication_failed,</group>
  </rule>

  <rule id="100104" level="10" frequency="5" timeframe="120">
    <if_matched_sid>100100</if_matched_sid>
    <same_source_ip />
    <description>OPNsense Web GUI brute force: 5 failures from $(srcip) in 2 min</description>
    <group>authentication_failures,</group>
  </rule>
</group>
```
룰 간단한 해석
```text
<rule id="100100" level="5"> #룰 번호 100000번대, 위험도:5 level 3이상이라 알림 생성
  <if_sid>6100</if_sid> #룰 6100(solaris_bsm)에 걸린 로그 중에서
  <match>Web GUI authentication error</match>#Web GUI authentication error 해당 글자가 있다면
  <description>OPNsense Web GUI login failed: user $(dstuser) from $(srcip)</description> 대시보드 알림 제목 : 디코더가 뽑아낸 user, ip로 채워짐
  <group>authentication_failed,</group> #분류 태그로 대시보드에서 rule.groups: authentication_failed 로 검색 가능

# 같은 아이피가 2분안에 웹 GUI 로그인을 5번 틀리면 Brute force 의심 level 10 알림
</rule>
  <rule id="100104" level="10" frequency="5" timeframe="120"> #룰 번호, 위험도:10, 빈도수:5번, 타임프레임:120초(2분)안에
    <if_matched_sid>100100</if_matched_sid> #룰 100100번이
    <same_source_ip /> #같은 출발지 IP에서 발생하면
    <description>OPNsense Web GUI brute force: 5 failures from $(srcip) in 2 min</description>
    <group>authentication_failures,</group>
  </rule>
```
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-7.png)

---

## 7. 서버에서 해당 로그를 어떻게 디코딩하는지 확인3
커스텀 디코더와 룰을 통해 로그인 실패 사용자의 이름과 IP가 탐지되고있음
```bash
sudo /var/ossec/bin/wazuh-logtest
#서버가 받은 로그인 실패 로그 한 줄 넣기
Dec 15 17:21:06 OPNsense.internal audit[39353]: /index.php: Web GUI authentication error for 'root' from 192.168.0.2
```
#결과
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-9.png)
- Phase 1 : 로그 머리 부븐을 정상적으로 쪼갬, 프로그램 이름 = Audit
- Phase 2 : dstuser : root, srcip : 192.168.0.2 = 디코더 정상
- Phase 3 : id : 100100, level : 5, 설명에 사용자, IP 채워짐 = 룰 정상
- 추가로 맨 밑에 Alert to be generated. = 알림 생성됨

## 8. 실제 탐지 실습
- OPNsense 대시보드에서 `root` / `!@#$%^&@!@#` 로 일부로 로그인 실패 후 Wazuh 대시보드 확인
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-10.png)
_root 계정과 실패한 PC 의 IP가 룰 100100에 의해 탐지 된 모습을 확인_
- 같은 IP로 120초 안에 로그인 5번 실패 후 Wazuh 대시보드 확인
![alt text](/assets/images/posts/2026-12-15-wazuh-loginfaild-ruleset/image-11.png)
_같은 IP로 2분안에 5번이상 요청이 실패했다는 알람 확인


## 9. 각 종 확인 명령어
```bash
#커스텀 디코더 편집
sudo nano /var/ossec/etc/decoders/local_decoder.xml
#커스텀 룰 편집
sudo nano /var/ossec/etc/rules/local_rules.xml
#디코더 룰,문법 검사
sudo /var/ossec/bin/wazuh-analysisd -t
#매니저 재시작
sudo systemctl restart wazuh-manager
#에이전트가 읽는 syslog.log 파일 확인하는 방법
grep "authentication error" /var/ossec/logs/opnsense_syslog.log | tail -10
#에이전트가 읽는 파일 실시간으로 확인하는 방법
tail -f /var/ossec/logs/opnsense_syslog.log
#서버가 만든 룰의 알림을 만들었는지 확인하는 방법
sudo grep -A2 "Rule: 100100" /var/ossec/logs/alerts/alerts.log | tail -6
#sshlockout 테이블에 추가된 IP확인
pfctl -t sshlockout -T show
#sshlockout 테이블에 추가된 IP 삭제
pfctl -t sshlockout -T delete <삭제할 IP>
#방화벽 차단 로그
grep -i block /var/log/filter/latest.log \| tail -20
#로그인 실패 로그
grep "authentication error" /var/log/audit/audit_날짜.log \| tail -5
#연결된 agent 목록
sudo /var/ossec/bin/agent_control -l
```
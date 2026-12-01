---
title: "[OPNsense] Wazuh agent"
date: 2026-11-25 18:24:08 +0900
---

**\[Wazuh Agent 설치 및 세팅\]**<br>
OPNsense의 System\> Frimware \> plugin 에서 손쉽게 설치 가능하다.

![플러그인 목록에 설치된 os-wazuh-agent](/assets/images/posts/opnsense-wazuh-agent/01.png)

우리는 솔루션을 Vlan 10번에 쓰기로 했으니, Service \> Wazuh agent \> Settings<br>
Wazuh Server(매니저) : 10.10.10.10<br>
포트 : 1515 를 입력해주자.

**\[각 항목에 대한 설명\]**<br>
**Enable** \: 에이전트 서비스를 켬<br>
**Manager hostname** \: Wazuh server IP 주소로 1514(로그), 1515(등록) 둘다 해당 주소로 전송됨<br>
<span style="color: #ee2323">**Applications** \: OPNsense의 각종 서비스 로그중 어떤 것을 보낼지 고름</span><br>
<span style="color: #ee2323">**Intrusion detection event** \: Suricata 탐지로그 Suricata에 의해 작성된 eve.josn를 Wazuh로 보낼지</span><br>
**Active response** \: 방화벽에게 특정 아이피 차단 명령 내리는 기능<br>
**Enrollment** \: Wazuh 서버에 처음 등록할 때 쓰는 비밀번호 , Port : 등록 요청 포트(기본값 1515)<br>
**Policy monitoring and anomaly detection** \: 보안&nbsp; 설정 점검, 루트킷 이상탐지<br>
**System inventory** \: 방화벽에 설치된 패키지나 포트 네트워크 정보를 주기적으로 Wazuh 서버에 보냄<br>
**File integrity monitoring** \: 중요한 스시템파일과 설정 파일의 무결성 검사

![Wazuh Agent 설정 화면](/assets/images/posts/opnsense-wazuh-agent/02.png)

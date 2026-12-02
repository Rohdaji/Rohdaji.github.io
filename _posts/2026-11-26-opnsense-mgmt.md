---
title: "[OPNsense] MGMT"
date: 2026-11-26 17:47:48 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: [OPNsense, VLAN, DHCP]
---

OPNsense - 스위치 - 각서버들

OPNsense를 직결로 연결해 관리하기보다는 스위치에 vlan 99를 두고 스위치를 통해 노트북에서 접속하고 스위치 관리까지 하려고한다.

그러기 위해서 먼저 관리 포트(re1)를 10.10.99.1/24로 두자

---

**Interface:\[MGMTNIC2\]**

![MGMTNIC2 인터페이스 설정 화면](/assets/images/posts/opnsense-mgmt/01.png)

---

**\[Firewall Rules\]**
**Interface rule : MGMTNIC2**
**Filter : 출발지 포트 (MGMTNIC network(10.10.99.0/24)로 부터), action 등 설정해주기**

![MGMTNIC2 방화벽 규칙 편집 화면](/assets/images/posts/opnsense-mgmt/02.png)

---

**\[Service Dnsmasq DNS & DHCP\]** **General**
**Interface에 MGMTNIC2 추가**
**DHCP authoritative 체크 : 노트북이 예전 IP를 요청하면 바로 거절하고 새 IP를 줘서 빠름**
**나머진 기본값으로 세팅**

![Dnsmasq DNS & DHCP의 General 설정 화면](/assets/images/posts/opnsense-mgmt/03.png)

---

**\[Service Dnsmasq DNS & DHCP\]** DHCP ranges
Interface : MGMTNIC2
Start address : 10.10.99.100
End address : 10.10.99.150
Subnetmask : automatic (인터페이스 설정 /24를 자동으로 따라감)
Lease time : IP 대여시간 (기본 1일)
Domain : 넣은 값이 장비 이름 뒤에 붙음(?)
Disable HA sync : X (방화벽 두 대를 이중화 해서 쓸 때, 설정을 다른 방화벽에 자동으로 복사하는 기능)

![MGMTNIC2의 DHCP 범위 설정 화면](/assets/images/posts/opnsense-mgmt/04.png)

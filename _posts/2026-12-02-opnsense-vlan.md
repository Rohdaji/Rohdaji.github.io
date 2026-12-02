---
title: "[OPNsense] VLAN Setting"
date: 2026-12-02 01:41:02 +0900
category: Project
subcategory: SOTI 보안 인프라 구축
tags: [OPNsense, VLAN]
---

OPNsense VLAN 세팅

스위치에 VLAN을 만들어준 상태에서 방화벽에도 VLAN 설정을 해 WAN(내 노트북 네트워크)에서 Wazuh server로 ssh 연결 및 ping 테스트를 진행하려고한다.

---

**Interface-Device-\[VLAN\]**

Device : vlan0.10 (vlan0. 형식을 유지하고 뒤에 번호를 매겨야함)
Parent : em0(em0 포트를 vlan으로 나눌 것임)
Vlan tag : 10 (패킷 뒤에 붙힐 태그 지정 vlan 번호랑 맞추는것이 관례)
![alt text](/assets/images/posts/2026-12-02-opnsense-vlan/image-1.png)

---

**Interface-\[VLAN10\]**

만들어둔 VLAN에 고정 IP를 부여(10.10.10.1 으로,  Wazuh server의 게이트웨이로 사용할것임)
![alt text](/assets/images/posts/2026-12-02-opnsense-vlan/image-2.png)

---

**Interface-Rules**
ping 테스트를 위해 Rule 설정
interface(rule)(어디서 요청이 들어오는가?) : WANNIC1(내 노트북은 WAN에 위치해 있음)
WANNIC1 network에서 Vlan10 network로 들어오는 ICMP Protocol을 모두 허용하겠다는 뜻

![alt text](/assets/images/posts/2026-12-02-opnsense-vlan/image-4.png)

---


![alt text](/assets/images/posts/2026-12-02-opnsense-vlan/image-3.png)
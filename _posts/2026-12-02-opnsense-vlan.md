---
title: "[OPNsense] VLAN Setting version1"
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

**Interface-Diagnostics-Ping**
10.10.10.10(Wazuh server)로 방금 만든 Vlan0.10(10.10.10.1)에서 핑 테스트 결과 loss 0.0%을 확인할 수 있고, Received가 점점 늘어나는것을 보고 Ping이 정상적으로 가고있다는 것을 알 수 있다. 

![alt text](/assets/images/posts/2026-12-02-opnsense-vlan/image-5.png)

---

**Interface-Rules**
그 다음 SSH 연결을 위해 Rule을 설정 하자
ICMP Rule 추가와 마찬가지로 SSH Protocol을 추가해 외부에서 들어오는 SSH 연결을 허용해 주었다.

![alt text](/assets/images/posts/2026-12-02-opnsense-vlan/image-3.png)

---

WAN(노트북)에서 내부 10.10.10.10까지 연결이 된 모습이다.

![alt text](/assets/images/posts/2026-12-02-opnsense-vlan/image-6.png)

---

하지만, 이 방식은 외부에서 내부망으로 직접 연결하는 방식이게 권하진 않으나, Wazuh server에 ssh 연결을 하고 서버 세팅을하기위해서 임시조치 함

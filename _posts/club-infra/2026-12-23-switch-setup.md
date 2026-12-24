---
title: '[Switch] 스위치 설정과 Trunk'
post_slug: switch-setup
date: 2026-12-23 13:53:00 +0900
tags: []
---

## 1. 스위치 VLAN 구성

[스위치 포트 · VLAN 구성](https://claude.ai/assets/images/posts/bc34d912-ac1b-423d-bf8c-2be39cd7ff11.png)

| 포트 | 장비 | 모드 | VLAN |
| --- | --- | --- | --- |
| 1 | OPNsense (관리) | access | 99 |
| 2 | OPNsense (트렁크) | trunk | 10, 20, 40, 50 |
| 3–4 | 관리용 노트북 | access | 99 |
| 5–6 | Wazuh, Zabbix | access | 10 |
| 7, 9 | 컨트롤러·컴퓨트 NIC1 | trunk | 20, 30 |
| 8, 10 | 컨트롤러·컴퓨트 NIC2 | trunk | 40, 50 |
| 11 | 스토리지 | access | 30 |
| 12–24 | 미사용 | shutdown | 999 |

### VLAN 생성

```plain
vlan 10
 name MONITORING
vlan 20
 name CLOUD-MGMT
vlan 30
 name STORAGE
vlan 40
vlan 50
vlan 99
 name MGMT
vlan 999
 name UNUSED
exit
```

### OPNsense

- OPNsense의 관리용 NIC(re1)를 관리망(VLAN 99)에 연결하는 포트
- #e1의 IP는 OPNsense에서 직접 설정
- VLAN10,20,40,50의 트래픽을 랜선 하나로 OPNsense와 주고받기 위해 트렁크로 설정

```plain

interface GigabitEthernet0/1
 description OPNSENSE-re1-MGMT
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast
 

interface GigabitEthernet0/2
 description OPNSENSE-em0-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 10,20,40,50
 switchport mode trunk
```

### 관리용 노트북

- 노트북을 스위치에 연결해 내부 장비를 접속할 포트

```plain
interface range GigabitEthernet0/3 - 4
 description ADMIN-LAPTOP
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast
```

### 솔루션

- Wazuh와 zabbix는 vlan10에 포함되어있음

```plain
interface GigabitEthernet0/5
 description WAZUH
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast

interface GigabitEthernet0/6
 description ZABBIX
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
```

### 컨트롤러

- NIC1(7번): 서버 간 관리 통신(VLAN20)과 스토리지 통신(VLAN 30)
- NIC2(8번): VM(인스턴스) 통신(VLAN 40,50)

```plain
interface GigabitEthernet0/7
 description CONTROLLER-NIC1-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 20,30
 switchport mode trunk

interface GigabitEthernet0/8
 description CONTROLLER-NIC2-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 40,50
 switchport mode trunk
```

### 컴퓨트

- 컨트롤러와 같은 망에 있어야 서로 통신할 수 있어 포트 구성이 같음
- NIC1(9번)은 VLAN 20,30을 NIC2(10번)는 VLAN 40,50을 사용

```plain
interface GigabitEthernet0/9
 description COMPUTE-NIC1-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 20,30
 switchport mode trunk

interface GigabitEthernet0/10
 description COMPUTE-NIC2-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 40,50
 switchport mode trunk
```

### 스토리지

- 스토리지 전용망(VLAN 30)에만 연결
- 컨트롤러, 컴퓨트와 같은 VLAN에 있어 방화벽을 거치지 않고 통신

```plain
interface GigabitEthernet0/11
 description STORAGE
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
```

### 미사용 포트

```plain
interface range GigabitEthernet0/12 - 24
 description UNUSED
 switchport mode access
 switchport access vlan 999
 shutdown
```

### 컨트롤러와 컴퓨트가 포트를 2개씩 쓰는 이유 (7–8, 9–10번)

컨트롤러와 컴퓨트에는 랜카드(NIC)를 2개씩 두고, 용도에 따라 망을 나눴다.

- **서버 접속 보호**: OpenStack은 VM을 외부와 연결할 때 랜카드 하나를 가상 스위치에 넘겨서 쓴다. 관리용 랜카드를 따로 두면 이 과정에서 서버 접속이 끊길 위험을 줄일 수 있다.
- **트래픽 분리**: VM이 트래픽을 많이 써도 관리·스토리지 통신이 영향을 덜 받는다.

### 스토리지망(VLAN 30)을 방화벽에 연결하지 않은 이유

스토리지 트래픽이 방화벽을 거치면 방화벽의 1Gbps 포트가 병목이 된다. 그래서 컨트롤러와 컴퓨트를 VLAN 30에도 직접 연결해, 방화벽을 거치지 않고 스토리지와 통신하도록 설계했다.

```plain
enable
configure terminal
hostname SW-LAB
service timestamps debug datetime msec
service timestamps log datetime msec
spanning-tree mode pvst

vlan 10
 name MONITORING
vlan 20
 name CLOUD-MGMT
vlan 30
 name STORAGE
vlan 40
vlan 50
vlan 99
 name MGMT
vlan 999
 name UNUSED
exit

interface GigabitEthernet0/1
 description OPNSENSE-re1-MGMT
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast

interface GigabitEthernet0/2
 description OPNSENSE-em0-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 10,20,40,50
 switchport mode trunk

interface range GigabitEthernet0/3 - 4
 description ADMIN-LAPTOP
 switchport mode access
 switchport access vlan 99
 spanning-tree portfast

interface GigabitEthernet0/5
 description WAZUH
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast

interface GigabitEthernet0/6
 description ZABBIX
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast

interface GigabitEthernet0/7
 description CONTROLLER-NIC1-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 20,30
 switchport mode trunk

interface GigabitEthernet0/8
 description CONTROLLER-NIC2-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 40,50
 switchport mode trunk

interface GigabitEthernet0/9
 description COMPUTE-NIC1-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 20,30
 switchport mode trunk

interface GigabitEthernet0/10
 description COMPUTE-NIC2-TRUNK
 switchport trunk encapsulation dot1q
 switchport trunk allowed vlan 40,50
 switchport mode trunk

interface GigabitEthernet0/11
 description STORAGE
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast

interface range GigabitEthernet0/12 - 24
 description UNUSED
 switchport mode access
 switchport access vlan 999
 shutdown

interface Vlan1
 no ip address
 shutdown

interface Vlan99
 ip address 10.10.99.x 255.255.255.0
 no shutdown
exit

ip default-gateway 10.10.99.x
end
write memory

```

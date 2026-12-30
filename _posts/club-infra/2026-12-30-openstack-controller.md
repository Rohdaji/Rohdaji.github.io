---
title: '[OpenStack] Controller Network setting'
post_slug: openstack-controller
date: 2026-12-30 18:17:00 +0900
tags: []
---

내부망 노트북에서 OpenStack 컨트롤러(10.10.20.10)로 SSH 접속이 되게 하려면 **컨트롤러 netplan, ipTIME 공유기, OPNsense** 세 곳을 설정해야 한다. 이 글은 세 곳에 넣은 설정을 정리한 것이다.

### 실습 환경

| 장비 | 역할 | 주소·포트 |
| --- | --- | --- |
| TP-Link 공유기 | 외부망 | 10.0.0.0/24 |
| ipTIME 공유기 | 내부망(사내망), 노트북 연결 | 192.168.0.0/24 |
| OPNsense | 방화벽, VLAN 게이트웨이 | WAN 192.168.0.6, em0 = 서버 VLAN trunk, re1 = 관리 포트 (10.10.99.1) |
| Cisco Catalyst 3560G | VLAN 스위치 | Gi0/2 = OPNsense em0 trunk, Gi0/7 = 컨트롤러 |
| 컨트롤러 (Ubuntu 24.04) | OpenStack 컨트롤러 | VLAN 20 10.10.20.10, VLAN 30 10.10.30.10 |

연결 순서는 TP-Link → ipTIME → OPNsense → 3560G → 서버다.

각 VLAN의 게이트웨이는 OPNsense의 VLAN 인터페이스(10.10.x.1)다.

## 1. 컨트롤러 netplan 설정

스위치 Gi0/7은 VLAN 20과 30을 받는 trunk 포트다. 그래서 컨트롤러는 물리 NIC `enp0s31f6` 하나를 `vlan20`과 `vlan30`으로 나눠 태그를 붙여 보낸다.

```plain
sudo nano /etc/netplan/~~~~.yaml
```

```plain
network:
  version: 2
  ethernets:
    enp0s31f6:              
      dhcp4: false
  vlans:
    vlan20:
      id: 20                   # 패킷에 붙는 태그
      link: enp0s31f6          # 이 물리 NIC 위에 만든다
      addresses: [10.10.20.10/24]
      routes:
        - to: default          # 다른 대역으로 가는 패킷은 전부
          via: 10.10.20.1      # OPNsense로 보낸다
    vlan30:
      id: 30
      link: enp0s31f6
      addresses: [10.10.30.10/24]   # 스토리지 직결용
```

### 막혔던 부분 1: 스위치가 VLAN 20, 30이면 netplan도 20, 30으로 나눈다

trunk 포트는 태그를 보고 VLAN을 구분하고, 그 태그는 컨트롤러가 직접 붙여서 보내야 한다. 처음에는 `enp0s31f6`에 IP를 바로 넣어서 패킷이 태그 없이 나갔다. Gi0/7은 VLAN 20과 30만 허용하므로 태그 없는 패킷(native VLAN 1)은 스위치에서 버려졌고, OPNsense까지 가지도 못했다.막혔던 부분 2: `to`는 `default`로 둔다

`to`는 패킷의 목적지, `via`는 그 패킷을 넘겨줄 장비다. 처음에는 `to: 10.10.0.0/16`으로 넣어서 컨트롤러가 10.10.x.x로 가는 길만 알고 있었다. 노트북의 SSH 요청은 컨트롤러까지 도착했지만, 응답의 목적지는 노트북(192.168.0.2)이라 보낼 길이 없어 접속이 안 됐다.

`default`는 따로 정해 둔 길이 없는 목적지 전부를 뜻한다. `to: default`로 바꾸면 노트북으로 가는 응답도 OPNsense로 나간다.

### 적용과 확인

```plain
sudo netplan generate          # 문법 확인
sudo netplan apply
ip -br a                       # vlan20, vlan30 확인
ip route                       # default via 10.10.20.1 확인
```

## 2. ipTIME 공유기 설정

공유기는 서버망(10.10.x.x)이 어디 있는지 모르므로 OPNsense로 보내라고 알려준다. **고급 설정 → 네트워크 관리 → 라우팅 테이블 관리**에서 추가한다.

![](/assets/images/posts/20261230-200306.png)

Gateway `192.168.0.6`은 OPNsense의 WAN 주소다.

## 3. OPNsense 설정

### VLAN 20 만들기

**Interfaces → Devices → VLAN**에서 추가한다.

![](/assets/images/posts/20261230-200642.png)

**Interfaces → Assignments**에서 VLAN 20을 추가하고, 생긴 인터페이스를 열어 설정한다.

![](/assets/images/posts/20261230-200625.png)

이 주소가 VLAN 20의 게이트웨이가 된다. 저장한 뒤 **Apply changes**까지 눌러야 적용된다.

![](/assets/images/posts/20261230-200605.png)

**Firewall → Rules**

기존 vlan10 번 TCP, ICMP 룰에 vlan20을 추가해 WAN(노트북)에서 내부 Controller 로 ssh접속과 ping 테스트를 가능하게 한다.

![](/assets/images/posts/20261230-200753.png)

## 연결 확인

노트북 PowerShell에서 확인한다.

```plain
ping 10.10.20.1                             
ping 10.10.20.10                            
ssh controller@10.10.20.10
```

---
title: '[OpenStack]storage VLAN 설정과 네트워크 연결'
post_slug: openstack-storage-vlan-network
date: 2026-12-29 20:50:00 +0900
tags: []
---

오늘 한 것은 OpenStack 구축을 위해 Storage 서버를 구축하고 VLAN 설정까지 마쳤다. 설정보다 서버에 리눅스 올리는게 더 오래걸린듯하다..ㅋㅋ

구성 : 스토리지 ─[Gi0/11: access 30]─ 스위치 ─[Gi0/2: trunk]─ OPNsense(10.10.30.1)

## 1. 트렁크에 VLAN 30추가

`show interface trunk`로 확인하니 OPNsense로 가는 Gi0/2에 VLAN 10,20,40,50만 허용 되어 있고 30이 빠져 있었다.

```plain
#Gi0/2에 Vlan30 도 허용
en
conf t
interface GigabitEthernet0/2
switchport trunk allowed vlan add 30
end
#설정 확인
show interfaces trunk
```

![](/assets/images/posts/20261229-210604.png)

## 2. 스토리지 포트 설정

스토리지는 VLAN 하나만 사용하므로 access 포트로 설정

```plain
interface GigabitEthernet0/11
description STORAGE
switchport mode access
switchport access vlan 30
spanning-tree portfast
```

![](/assets/images/posts/20261229-210717.png)

## 3. 스위치 포트 LED가 켜지지 않는 문제 해결

스위치 설정은 정상적으로 마쳤으나, 스위치 포트 11번에 불이 들어오지 않음

이는 Storage 서버의 랜카드 상태가 `down` 이었기 때문

추가로 netplan 설정 파일도 없기 때문에 netplan 설정 파일을 만들고, 랜카드를 `up` 시켜 해결

```plain
# sudo /etc/netplan/01-storage.yam
network:
  version: 2
  renderer: networkd
  ethernets:
    enp0s31f6:
      dhcp4: false
      addresses:
        - 10.10.30.10/24
      routes:
        - to: default
          via: 10.10.30.1
      nameservers:
        addresses: [8.8.8.8]
```

```plain
sudo chmod 600 /etc/netplan/01-storage.yaml
sudo netplan apply
```

```plain
ip -br link
sudo ip link set enp0s31f6 up
```

## 4.연결 테스트를 위한 방화벽 ICMP 룰 추가 & 테스트

**[Firewall - Rules]**

![](/assets/images/posts/20261229-211314.png)

설정이 제대로 들어갔다면, OPNsense와 Storage는 서로 Ping이 갈 것이다.

![](/assets/images/posts/20261229-212553.png)

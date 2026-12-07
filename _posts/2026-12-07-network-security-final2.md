---
title: "네트워크 보안 실습 최종본2"
date: 2026-12-07 15:31:55 +0900
category: Class
subcategory: 네트워크 보안 실습
tags: [Network,UTM]
---

2026 12 01 최종본

최종 망구성

![](/assets/images/posts/network-security/41.png)

칼리 IP : 200.200.200.1/24 로 세팅되어있음

<table>
<tr>
<td>R1</td>
<td>R2</td>
<td>R3</td>
<td></td>
</tr>
<tr>
<td>config t<br />hostname HACKER<br />interface FastEthernet0/0<br />ip address 100.100.100.254 255.255.255.0<br />no shutdown<br />exit<br />interface Serial1/0<br />ip address 1.1.1.1 255.255.255.252<br />no shutdown<br />exit<br />router ospf 1<br />router-id 1.1.1.1<br />network 100.100.100.0 0.0.0.255 area 0<br />network 1.1.1.0 0.0.0.3 area 0<br />passive-interface f0/0<br />exit<br />ip dhcp pool HACKER<br />network 100.100.100.0 255.255.255.0<br />default-router 100.100.100.254<br />dns-server 200.200.200.1<br />ip dhcp excluded-address 100.100.100.254<br />end<br />show ip dhcp pool<br />show ip dhcp binding<br />show ip dhcp conflict<br /></td>
<td><br />enable<br />configure terminal<br />hostname R2<br />interface s1/1<br />ip address 1.1.1.2 255.255.255.252<br />no shutdown<br />exit<br />interface s1/0<br />ip address 2.2.2.1 255.255.255.252<br />no shutdown<br />exit<br />router ospf 1<br />router-id 2.2.2.2<br />network 1.1.1.0 0.0.0.3 area 0<br />network 2.2.2.0 0.0.0.3 area 0<br />exit<br />end<br /></td>
<td><br />enable<br />configure terminal<br />hostname VICTIM<br />interface s1/1<br />ip address 2.2.2.2 255.255.255.252<br />no shutdown<br />exit<br />interface f0/0<br />ip address 200.200.200.254 255.255.255.0<br />no shutdown<br />exit<br />router ospf 1<br />router-id 3.3.3.3<br />network 2.2.2.0 0.0.0.3 area 0<br />network 200.200.200.0 0.0.0.255 area 0<br />passive-interface f0/0<br />exit<br />ip dhcp pool VICTIM<br />network 200.200.200.0 255.255.255.0<br />default-router 200.200.200.254<br />dns-server 200.200.200.1<br />ip dhcp excluded-address 200.200.200.254<br />end<br />show ip dhcp pool<br />show ip dhcp binding<br />show ip dhcp conflict</td>
<td></td>
</tr>
</table>

---

\[스위치 포트 미러링\]

enable

configure terminal

monitor session 1 source interface fastethernet 1/1 - 14

monitor session 1 destination interface fastethernet 1/15

end

show monitor session 1

---

\[UTM 설정\]

제일 먼저 칼리에서 UTM 까지 핑이 가는지 테스트 후 진행

- Interface

DMZ, Inside, Outside 추가하기

![](/assets/images/posts/network-security/42.png)

- DHCP

DMZ, Inside DHCP 설정

![](/assets/images/posts/network-security/43.png)

ip 확인

![](/assets/images/posts/network-security/44.png)

- 네트워크 정의

![](/assets/images/posts/network-security/45.png)

![](/assets/images/posts/network-security/46.png)

![](/assets/images/posts/network-security/47.png)

![](/assets/images/posts/network-security/48.png)

- NAT 설정(일단 꺼두기)

![](/assets/images/posts/network-security/49.png)

---

- 방화벽 설정 (Any to outside, inside to Any)를 열어준다.

![](/assets/images/posts/network-security/50.png)

- 칼리(외부)에서 내부, 내부에서 외부로 핑

Gateway is ping visible 옵션때문에 방화벽 룰 상관없이 방화벽 자기 인터페이스에 대한 ping에 응답함

![](/assets/images/posts/network-security/51.png)

칼리(외부) → 방화벽 인터페이스 핑테스트

![](/assets/images/posts/network-security/52.png)

VPCS(inside) → Kali 핑 테스트

라우팅 테이블에 내부 IP가 정의 되어있지않아 방화벽을 열어줘도 내부에서 외부로 핑이 안감.

![](/assets/images/posts/network-security/53.png)

마스커레이딩을 통해 VPCS(inside) → Kali(Any)로 나가는 요청에서 VPCS의 IP를 방화벽 Outside(200.200.200.1)로 바꿔야한다.

![](/assets/images/posts/network-security/54.png)

마스커레이딩 적용후 핑이 정상적으로 나가는 모습

![](/assets/images/posts/network-security/55.png)

Kali에서 tcpdump로 ICMP의 출발지 IP를 확인했을때 200.200.200.1 인걸 확인할 수 있다.

![](/assets/images/posts/network-security/56.png)

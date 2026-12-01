---
title: "[OPNsense] 방화벽 세팅"
date: 2026-11-24 14:56:53 +0900
---

26/11/23

LAN(em0) - 온보드 Intel<br>
WAN(re0) - NIC1(하단)<br>
MGMT(re1) - NIC2(상단)

노트북에 RJ랜선을 꼽을 수 없어서 WAN으로 Dashboard 에 접속하려고 한다.

OPNsense 는 기본적으로 WAN에서 들어오는 패킷은 차단하기에 방화벽을 임시 해제하고&nbsp; WAN으로 접속한 후, 내 노트북 IP를 화이트리스트로 추가해 http, https접속을 허용해주었다.

1\. 방화벽 임시 해제<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- pfctl -d

2\. 노트북에서 GUI 접속<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- https://\<WAN IP\> 에 접속<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- 일반 창에서 csrf 에러가 날 수 있으니 시크릿 창에서 진행<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- WAN IP는 콘솔 첫 화면에서 확인 가능

3\. 허용할 IP를 Alias로 등록<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- Firewall \> Aliases \> + <br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\- Name : \<아무별명\><br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\- Type : Host(s)<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\- Content : 허용 할 노트북 IP<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\- Save \> Apply

4\. WAN의 사설 대역 차단 해제<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- Interface \> \[WAN\]<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\- Block private networks(사설 네트워크 차단)체크 해제. 노트북 IP가 사설대역대라서 옵션이 켜져있다면 노트북 IP가 규칙보다 먼저 차단됨<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\- Save \> Apply changes

5\. WAN 허용 규칙 추가<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- Firewall \> Rules \> WAN \> +<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\- **Action** \: Pass, **Interfaces** \: WAN, **Direction** \: in, **TCP/IP Version** \: IPv4, **Protocol** \: tcp. **Source(출발지)** \: \<Aliases에 등록한 별칭이름\>, **Destination** \: WAN address, **Destination** **port** \: HTTPS&HTTP, **Description** \: Allow GUI from laptop<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- Save \> Apply changes

6\. 방화벽 다시 켜기<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- pfctl -e

7\. 검증 <br>
&nbsp;&nbsp;&nbsp;&nbsp;\- 방화벽이 켜진 상태에서 노트북에서 https://\<WAN IP\>로 접속

8\. 백업<br>
&nbsp;&nbsp;&nbsp;&nbsp;\- System \> Configuration \> Backups 에서 새 백업을 받아두기

**보통 방화벽은 MGMT로 관리하기에 해당 방식은 추천되지 않는다.**

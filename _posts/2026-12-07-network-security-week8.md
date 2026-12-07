---
title: "네트워크 보안 실습 8주차"
date: 2026-12-07 15:29:12 +0900
category: Class
subcategory: 네트워크 보안 실습
tags: [Network]
---

\[8주차\]

만료된 방화벽 새로 올리기 꼭 os 는 리눅스 os 구분은 other linux!!

![](/assets/images/posts/network-security/15.png)

![](/assets/images/posts/network-security/16.png)

어댑터 4개 만들고 1번 어댑터는 호스트전용~

![](/assets/images/posts/network-security/17.png)

올려진 UTM VM 실행 후 아이피는 192.168.56.101/24 주기~

웹에서 접속하고 비밀번호 설정하고

gns3 perference에 만든 UTM 추가하고 실행 시켜보기~

![](/assets/images/posts/network-security/18.png)

추가로 칼리 리눅스 100.100.100.0/24 네트워크 대역대 설정~

![](/assets/images/posts/network-security/19.png)

UTM DHCP에 inside, DMZ 추가

![](/assets/images/posts/network-security/20.png)

DMZ 에 있는 우분투 서버

etc/netplan/50\[tab\]

DHCP UTM에서 자동으로 IP 할당

![](/assets/images/posts/network-security/21.png)



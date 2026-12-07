---
title: "보안네트워크 (노션 원본)"
date: 2026-12-07 00:00:00 +0900
category: Class
subcategory: 네트워크 보안 실습
tags: []
---

<!--
노션 "보안네트워크" 페이지 전체를 그대로 옮긴 초안입니다. _drafts 폴더라 사이트에는 나오지 않습니다.
[N주차] 표시를 기준으로 필요한 부분을 잘라서 git new로 만든 주차별 글에 붙여 넣으세요.
이미지는 assets/images/posts/network-security/ 에 있고, 붙여 넣은 링크 그대로 사이트에서 보입니다.
-->

\[1,2주차\]

virtual box에 우분투 24.04 설치

-vmdk

\[3주차\]

UTM 설치

- other linux
- VMDK - 50GB 할당
- 네트워크 1 호스트전용어댑터, 나머지 3개 키기만하기
- 192.168.56.100 IP address 수정 → reboot → [https://192.168.56.100:4444](https://192.168.56.100:4444) 접속

gns3

run applicances on my local computer

preperence → virtual vm → utm 불러오기

![](/assets/images/posts/network-security/01.png)

요렇게 연결하면 된다~

\[5주차\]

VM templates

![](/assets/images/posts/network-security/02.png)

![](/assets/images/posts/network-security/03.png)

![](/assets/images/posts/network-security/04.png)

![](/assets/images/posts/network-security/05.png)

![](/assets/images/posts/network-security/06.png)

![](/assets/images/posts/network-security/07.png)

![](/assets/images/posts/network-security/08.png)

![](/assets/images/posts/network-security/09.png)

---

\[6주차\]

![](/assets/images/posts/network-security/10.png)

![](/assets/images/posts/network-security/11.png)

\[7주차\]

우분투 서버 설정 netplan apply 까지 해야 적용

![](/assets/images/posts/network-security/12.png)

NAT 설정

![](/assets/images/posts/network-security/13.png)

방화벽 설정

![](/assets/images/posts/network-security/14.png)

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

---

8주차 완성

---

\[최종\]

기존에 설정한것들을 바탕으로 최종본 만들기

![](/assets/images/posts/network-security/22.png)

칼리 - R1

칼리는 100.100.100.1 , 255,255,255,0 100.100.100.254로 세팅되어있음

**R1 라우터**

config t<br />hostname HACKER<br />interface FastEthernet0/0<br />ip address 100.100.100.254 255.255.255.0<br />no shutdown<br />exit<br />interface Serial1/0<br />ip address 1.1.1.1 255.255.255.252<br />no shutdown<br />exit<br />router ospf 1<br />router-id 1.1.1.1<br />network 100.100.100.0 0.0.0.255 area 0<br />network 1.1.1.0 0.0.0.3 area 0<br />passive-interface f0/0<br />exit<br />ip dhcp pool HACKER<br />network 100.100.100.0 255.255.255.0<br />default-router 100.100.100.254<br />dns-server 200.200.200.1<br />ip dhcp excluded-address 100.100.100.254<br />end<br />show ip dhcp pool<br />show ip dhcp binding<br />show ip dhcp conflict

**R2라우터<br />**enable<br />configure terminal<br />hostname R2<br />interface s1/1<br />ip address 1.1.1.2 255.255.255.252<br />no shutdown<br />exit<br />interface s1/0<br />ip address 2.2.2.1 255.255.255.252<br />no shutdown<br />exit<br />router ospf 1<br />router-id 2.2.2.2<br />network 1.1.1.0 0.0.0.3 area 0<br />network 2.2.2.0 0.0.0.3 area 0<br />exit<br />end

**R3라우터<br />**enable<br />configure terminal<br />hostname VICTIM<br />interface s1/1<br />ip address 2.2.2.2 255.255.255.252<br />no shutdown<br />exit<br />interface f0/0<br />ip address 200.200.200.254 255.255.255.0<br />no shutdown<br />exit<br />router ospf 1<br />router-id 3.3.3.3<br />network 2.2.2.0 0.0.0.3 area 0<br />network 200.200.200.0 0.0.0.255 area 0<br />passive-interface f0/0<br />exit<br />ip dhcp pool VICTIM<br />network 200.200.200.0 255.255.255.0<br />default-router 200.200.200.254<br />dns-server 200.200.200.1<br />ip dhcp excluded-address 200.200.200.254<br />end<br />show ip dhcp pool<br />show ip dhcp binding<br />show ip dhcp conflict

![](/assets/images/posts/network-security/23.png)

다음으로 UTM 설정

UTM GNS3에서 키면서 어댑터 1 호스트전용으로 바꿔주기

1. interfaces 추가를 통해 outside(e1), inside(e3), DMZ(e2) 구간 네트워크 대역대 설정

outside부분은 GW추가 나머지는 UTM이 게이트웨이 주소를 받아야하기에 IP에 각 네트워크 대역대 게이트웨이 주소를 넣어줌

![](/assets/images/posts/network-security/24.png)

2. DCHP로 inside, DMZ ip 부여

![](/assets/images/posts/network-security/25.png)

inside VPCS 한대 설정

![](/assets/images/posts/network-security/26.png)

DMZ webserver, mainserver, ids ip 확인

![](/assets/images/posts/network-security/27.png)
*web*

![](/assets/images/posts/network-security/28.png)
*main*

![](/assets/images/posts/network-security/29.png)
*IDS*

3. Network Definitions 으로 각 망에 있는 네트워크 장비들 추가

![](/assets/images/posts/network-security/30.png)

![](/assets/images/posts/network-security/31.png)

![](/assets/images/posts/network-security/32.png)

4. NAT 설정

http - webserver, pop3,ssh,FTP,ping - mainserver

![](/assets/images/posts/network-security/33.png)

5. 열어준 서비스가 칼리에서 사용이 가능한지 테스트 \[ping\]

Firewall → ICMP → Gateway forwards pings 꼭 체크

![](/assets/images/posts/network-security/34.png)

리눅스는 패킷을 보낼때  TTL 64로 시작하고 라우터를 지날때마다 1씩 줄어들음

TTL이 60 이라는것은 L3 장비 4개를 지났다는뜻이고

UTM → R3 → R2 → R1 을 지나 칼리한테 응답이 왔다는 것

mainserver에 ping 이 갔다는 뜻으로 해석하면 됨

![](/assets/images/posts/network-security/35.png)

5-2 \[HTTP\]

칼리에서 weberver로 curl -I [http://200.200.200.1](http://200.200.200.1) 을 통해 접속 OK 확인

![](/assets/images/posts/network-security/36.png)

방화벽 로그 확인 : 룰 1번에 의해 요청이 오고간 모습

![](/assets/images/posts/network-security/37.png)

6. 3대 서버 설치하기

6-1 GNS3에서 mainserver 끄고, virtualbox 에서 어댑터 2를 NAT로 두기 이때 gns3 에서 mainserver network adapters 1 로 유지, 이래야 gns3 에서 어댑터2를 안건들음

6-2 인터넷쪽으로 경로잡기

ip a                                 <br />ls /etc/netplan/                      <br />sudo cp /etc/netplan/50-cloud-init.yaml ~/netplan.bak  <br />sudo nano /etc/netplan/50-cloud-init.yaml

enp0s8::

dhcp: true

sudo apt install -y openssh-server 로 ssh 다운로드 받고

xshell 로 연결 (포트포워딩해주고)

(패키지 한번에 설치 웹, DNS, 메일)

sudo apt update<br />sudo apt install -y apache2 bind9 bind9utils dnsutils postfix dovecot-pop3d dovecot-imapd

(DNS 옵션 설정)

sudo tee /etc/bind/named.conf.options > /dev/null \<\<'EOF'<br />options \{<br />directory "/var/cache/bind";<br />recursion no;              // 내 도메인만 응답 (오픈 리졸버 방지)<br />allow-query \{ any; \};<br />listen-on \{ any; \};<br />listen-on-v6 \{ none; \};<br />dnssec-validation no;<br />\};<br />EOF

(존 등록)

sudo tee -a /etc/bind/named.conf.local > /dev/null \<\<'EOF'<br />zone "lab.test" \{<br />type master;<br />file "/etc/bind/db.lab.test";<br />\};<br />EOF

(존 파일)

sudo tee /etc/bind/db.lab.test > /dev/null \<\<'EOF'<br />\$TTL 86400<br />@   IN  SOA ns1.lab.test. admin.lab.test. (<br />2026111801 ; serial<br />3600       ; refresh<br />1800       ; retry<br />604800     ; expire<br />86400 )    ; minimum<br />IN  NS  ns1.lab.test.<br />IN  MX  10 mail.lab.test.<br />ns1     IN  A   200.200.200.1<br />www     IN  A   200.200.200.1<br />mail    IN  A   200.200.200.1<br />EOF

(검사 후 적용)

sudo named-checkconf<br />sudo named-checkzone lab.test /etc/bind/db.lab.test    # OK 나오면 정상<br />sudo systemctl restart named<br />dig @127.0.0.1 www.lab.test +short                      # 200.200.200.1<br />dig @127.0.0.1 lab.test MX +short                       # 10 mail.lab.test.

(웹 apache2)

echo "\<h1>MainServer - www.lab.test\</h1>" \| sudo tee /var/www/html/index.html<br />sudo systemctl restart apache2<br />curl [http://localhost](http://localhost/)

(메일 Postfix + Devecot)

sudo postconf -e "myhostname = mail.lab.test"<br />sudo postconf -e "mydomain = lab.test"<br />sudo postconf -e 'myorigin = \$mydomain'<br />sudo postconf -e 'mydestination = \$myhostname, \$mydomain, localhost.\$mydomain, localhost'<br />sudo postconf -e "mynetworks = 127.0.0.0/8 172.16.0.0/24"<br />sudo postconf -e "inet\_interfaces = all"<br />sudo postconf -e "inet\_protocols = ipv4"<br />sudo postconf -e "home\_mailbox = Maildir/"<br />echo "lab.test" \| sudo tee /etc/mailname<br />sudo systemctl restart postfix

(Dovecot (pop3/IMAP) 받기)

sudo sed -i 's\|^mail\_location = .\*\|mail\_location = maildir:~/Maildir\|' /etc/dovecot/conf.d/10-mail.conf<br />sudo sed -i 's\|^#disable\_plaintext\_auth = yes\|disable\_plaintext\_auth = no\|' /etc/dovecot/conf.d/10-auth.conf<br />sudo systemctl restart dovecot

(user1 ,user2 테스트 계정 만들고 내부에서 메일 보내기)

sudo adduser user1<br />sudo adduser user2<br />printf "Subject: test\\n\\nhello from user1\\n" \| sendmail -f user1@lab.test user2@lab.test<br />sudo ls /home/user2/Maildir/new/          # 파일이 생기면 수신 성공

(서비스 최종 확인)

sudo ss -tulnp \| grep -E ':(22\|25\|53\|80\|110\|143)\\b’

이제 방화벽에서 메일송신과 DNS를 추가

![](/assets/images/posts/network-security/38.png)

칼리에서 dig로 DNS 서버에 직접 질의

dig @200.200.200.1 www.lab.test +short     #방화벽에서 DNS mainserver로 DNAT 설정해둠

#칼리에서 dns 서버에게 뒤에 www.lab.test의 ip주소를 물어봄<br />dig @200.200.200.1 lab.test MX +short      # 10 mail.lab.test.

\# lab.test 도메인의 메일 서버를 물어봄

칼리에서 메일 보내보기

만들어진 user2 계정으로 메일을 보내보자

---

nc 200.200.200.1 25

EHLO kali

MAIL FROM : \<kali@kali.test>

RCPT  TO: \<user2@lab.test>

DATA

Subject : HI

hello user2

.

QUIT

![](/assets/images/posts/network-security/39.png)

---

nc 200.200.200.1 110

USER user2

PASS (비밀번호)

LIST

RETR (메일 숫자)

QUIT

![](/assets/images/posts/network-security/40.png)

---

sudo nano /etc/resolve.conf 파일에 nameserver를 200.200.200.1 로 둬서 메인서버에 깔린 DNS 서버 사용 존 파일을 보고 DNS 서버가 대답

메인서버 /etc/bind/named.conf.local에

lab.test 라는 도메인이름 등록해놨고

zone "lab.test" \{<br />type master;<br />file "/etc/bind/db.lab.test";<br />\};

/etc/bind/db.lab.test에 도메인의 실제 레코드를 넣어둠

www   IN  A  200.200.200.1<br />mail  IN  A  200.200.200.1

ex) www.lab.test 으로 가려면 200.200.200.1로 가라 라는뜻이고 방화벽 DNAT에서 해당 요청을 각 서버로 처리

최종 DNS 정리

nameserver = 내가 질문을 보낼 곳(200.200.200.1)

존 A레코드 = 접속할 답(200.200.200.1)

둘다 외부가 닿는 유일한 문이라 공인 IP가 들어감

7. IDS에서 mainserver에 오는 공격 탐지하기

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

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

칼리 IP : 100.100.100.1/24 로 세팅되어있음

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
no monitor session 1
monitor session 1 source interface fastethernet 1/0 - 14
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

DNAT 설정하기

이전에 외부에서 방화벽 외부로 들어오는 모든 요청에 대해서 허용을 해줬다. DNAT설정을 해주면 자동방화벽설정 체크를 통해서 해당 서비스는 따로 firewall 정책을 안줘도 되지만 일단 모든 요청에 대해 허용을 해놓았다.

![alt text](/assets/images/posts/2026-12-07-network-security-final2/image-1.png)

21,22,80 포트로 들어오는 요청을 Mainserver로 가게 NAT설정을 해주었다.

![alt text](/assets/images/posts/2026-12-07-network-security-final2/image.png)

Kali에서 Mainserver까지 http, ftp, ssh 연결이 잘 되는 모습이다.

![alt text](/assets/images/posts/2026-12-07-network-security-final2/image-3.png)
![alt text](/assets/images/posts/2026-12-07-network-security-final2/image-4.png)
![alt text](/assets/images/posts/2026-12-07-network-security-final2/image-2.png)

이제 3대 서버를 구축해보자

**GNS3에서 mainserver 종료 후, virtual box에서 mainserver 띄운 후 진행할것, 기본경로가 일반드라이버로 잡혀 인터넷이 안돼 패키지 설치가 불가능함.**

1.호스트 네임 설정
```bash
sudo su
hostnamectl set-hostname mail.victim.kr (Sendmail은 설치할 때 FQDN 호스트네임을 확인하기에 호스트네임을 먼저 정해두는것이 좋다)
nano /etc/hosts
200.200.200.1 mail.victim.kr mail < 추가
```

2.패키지 설치
```bash
apt update
apt -y install bind9 bind9-utils apache2 sendmail sendmail-cf dovecot-imapd dovecot-pop3d mailutils
```

3.DNS설정(Bind9)
3-1. 옵션 설정
```bash
cd /etc/bind
nano named.conf.options
options {
    directory "/var/cache/bind";
    dnssec-validation no;      // auto → no
    recursion yes;
    allow-query { any; };
    listen-on-v6 { any; };
};
```

3-2. 존 선언

```bash
nano named.conf.default-zones
zone "victim.kr" {
    type master;
    file "/etc/bind/victim.kr.zone";
};

```
3-3. 존 파일 작성
```bash
cp db.local victim.kr.zone
nano victim.kr.zone
$TTL    604800
@       IN      SOA     ns.victim.kr. root.victim.kr. (
                        2026120701  ; Serial (수정할 때마다 +1)
                        604800      ; Refresh
                        86400       ; Retry
                        2419200     ; Expire
                        604800 )    ; Negative Cache TTL
;
@       IN      NS      ns.victim.kr.
@       IN      A       200.200.200.1
@       IN      MX  10  mail.victim.kr.
ns      IN      A       200.200.200.1
www     IN      A       200.200.200.1
mail    IN      A       200.200.200.1
```

3-4. 문법 검사 및 재시작
```bash
named-checkconf
named-checkzone victim.kr /etc/bind/victim.kr.zone 
systemctl restart named
systemctl enable named
dig @localhost www.victim.kr +short 
dig @localhost victim.kr MX +short
```
4.메일 송신 서버(Sendmail)
4-1.수신 도메인 등록
```bash
nano /etc/mail/local-host-names
mail.victim.kr
victim.kr
```
4-2.sendmail.cf 수정
```bash
nano /etc/mail/sendmail.cf
- Ctrl+W로 Cwlocalhost를 검색해서 Cwvictim.kr로 바꾸기
- Ctrl+W로 Addr=127.0.0.1을 검색해서, 두 줄 모두에서 , Addr=127.0.0.1 부분을 지우기 외부 접속을 받기 위해서
(위 과정 명령어 버전)
sed -i 's/^Cwlocalhost$/Cwvictim.kr/' /etc/mail/sendmail.cf
sed -i 's/, *Addr=127\.0\.0\.1//' /etc/mail/sendmail.cf
grep -n "DaemonPortOptions\|^Cw" /etc/mail/sendmail.cf 
```

4-3.릴레이 허용
```bash
echo "victim.kr    RELAY" >> /etc/mail/access
makemap hash /etc/mail/access < /etc/mail/access
```

5.메일 수신 서버(dovecot)
5-1. dovecot.conf
```bash
nano /etc/dovecot/dovecot.conf
listen = * (주석해제 및 수정)
base_dir = /var/run/dovecot/ (주석해제)
disable_plaintext_auth = no (base_dir 밑에 새로 입력)
```

5-2. 10-mail.conf
```bash
nano /etc/dovecot/conf.d/10-mail.conf
mail_access_groups = mail
lock_method = fcntl
```

6.서비스 재시작 및 포트 확인
```bash
systemctl restart sendmail dovecot
systemctl enable sendmail dovecot
ss -tlnp | grep -E ':(25|53|80|110|143)\b'
```

6-1. 테스트 계정 생성 및 로컬 메일 테스트 
```bash
adduser user1
adduser user2
echo "test mail" | mail -s "hello" user1@victim.kr
ls -l /var/mail/        # user1 파일이 생기면 성공
```

8.Sophos UTM DNAT 및 방화벽 추가
DNS(53), SMTP, POP3, IMAP 
![alt text](/assets/images/posts/2026-12-07-network-security-final2/image-5.png)

9.kali 클라이언트 설정
```bash
apt update
apt -y install thunderbird
apt -y install evolutuon
echo "nameserver 200.200.200.1" > /etc/resolv.conf
dig www.victim.kr +short
nslookup mail.victim.kr
firefox http://www.victim.kr &
```

10.점검
kali 에서
```bash
nc -vzn -w 3 200.200.200.1 80
nc -vzn -w 3 200.200.200.1 25
nc -vzn -w 3 200.200.200.1 143
```

mainserver에서
```bash
nc -vzn -w 3 127.0.0.1 25
nc -vzn -w 3 172.16.0.2 25  #내부 IP로도 열려있는지
nc -vzn -w 3 172.16.0.2 143
```
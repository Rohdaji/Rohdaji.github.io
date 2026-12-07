---
title: "네트워크 보안 실습 최종본1"
date: 2026-12-07 15:31:42 +0900
category: Class
subcategory: 네트워크 보안 실습
tags: [Network, 3대서버]
---

# [최종] 기존 설정을 바탕으로 네트워크 인프라 및 3대 서버 구축

![전체 토폴로지](/assets/images/posts/network-security/22.png)

---

## 1. 라우터 및 OSPF / DHCP 기본 세팅

* **Kali Linux 네트워크 설정:** `100.100.100.1` / `255.255.255.0` (Gateway: `100.100.100.254`)

### R1 라우터 (`HACKER`)
```cisco
enable
configure terminal
hostname HACKER
interface FastEthernet0/0
 ip address 100.100.100.254 255.255.255.0
 no shutdown
 exit
interface Serial1/0
 ip address 1.1.1.1 255.255.255.252
 no shutdown
 exit
router ospf 1
 router-id 1.1.1.1
 network 100.100.100.0 0.0.0.255 area 0
 network 1.1.1.0 0.0.0.3 area 0
 passive-interface f0/0
 exit
ip dhcp pool HACKER
 network 100.100.100.0 255.255.255.0
 default-router 100.100.100.254
 dns-server 200.200.200.1
 exit
ip dhcp excluded-address 100.100.100.254
end

! 확인 명령어
show ip dhcp pool
show ip dhcp binding
show ip dhcp conflict
```

### R2 라우터 (`R2`)
```cisco
enable
configure terminal
hostname R2
interface s1/1
 ip address 1.1.1.2 255.255.255.252
 no shutdown
 exit
interface s1/0
 ip address 2.2.2.1 255.255.255.252
 no shutdown
 exit
router ospf 1
 router-id 2.2.2.2
 network 1.1.1.0 0.0.0.3 area 0
 network 2.2.2.0 0.0.0.3 area 0
 exit
end
```

### R3 라우터 (`VICTIM`)
```cisco
enable
configure terminal
hostname VICTIM
interface s1/1
 ip address 2.2.2.2 255.255.255.252
 no shutdown
 exit
interface f0/0
 ip address 200.200.200.254 255.255.255.0
 no shutdown
 exit
router ospf 1
 router-id 3.3.3.3
 network 2.2.2.0 0.0.0.3 area 0
 network 200.200.200.0 0.0.0.255 area 0
 passive-interface f0/0
 exit
ip dhcp pool VICTIM
 network 200.200.200.0 255.255.255.0
 default-router 200.200.200.254
 dns-server 200.200.200.1
 exit
ip dhcp excluded-address 200.200.200.254
end

! 확인 명령어
show ip dhcp pool
show ip dhcp binding
show ip dhcp conflict
```

![라우터 설정 확인](/assets/images/posts/network-security/23.png)

---

## 2. UTM 방화벽 설정

> **사전 작업:** GNS3에서 UTM을 부팅할 때 **어댑터 1을 호스트 전용(Host-Only)**으로 변경합니다.

### ① Interfaces 구간별 대역 설정
* `outside (eth1)`, `inside (eth3)`, `DMZ (eth2)` 인터페이스를 추가합니다.
* **핵심 포인트:** `outside` 구간에는 **Gateway 주소를 추가**하고, 나머지 구간(`inside`, `DMZ`)은 UTM 자체가 게이트웨이 역할을 하므로 각 대역의 **게이트웨이 IP**를 할당합니다.

![UTM 인터페이스 설정](/assets/images/posts/network-security/24.png)

### ② DHCP 설정 및 호스트 IP 확인
* UTM의 DHCP 기능을 활성화해 `inside`와 `DMZ`에 IP를 자동 할당합니다.

![UTM DHCP 설정](/assets/images/posts/network-security/25.png)

* **Inside VPCS IP 확인**
![Inside VPCS](/assets/images/posts/network-security/26.png)

* **DMZ 서버군 IP 확인 (`Webserver`, `Mainserver`, `IDS`)**
![Webserver IP](/assets/images/posts/network-security/27.png)
*Webserver*

![Mainserver IP](/assets/images/posts/network-security/28.png)
*Mainserver*

![IDS IP](/assets/images/posts/network-security/29.png)
*IDS*

### ③ Network Definitions 등록
각 망(`outside`, `inside`, `DMZ`)에 속한 네트워크 장비들을 객체로 정의합니다.

![Network Definitions 1](/assets/images/posts/network-security/30.png)
![Network Definitions 2](/assets/images/posts/network-security/31.png)
![Network Definitions 3](/assets/images/posts/network-security/32.png)

### ④ NAT (DNAT) 포트포워딩 설정
외부(`outside`)에서 공인 IP(`200.200.200.1`)로 들어오는 트래픽을 내부 서버로 연결합니다.
* **HTTP (`80`)** → `Webserver`
* **POP3 (`110`), SSH (`22`), FTP (`21`), Ping (ICMP)** → `Mainserver`

![NAT 설정](/assets/images/posts/network-security/33.png)

---

## 3. 외부(Kali) → 내부 서비스 통신 테스트

### ① Ping (ICMP) 테스트
> **주의:** `Firewall → ICMP → **Gateway forwards pings**` 옵션을 반드시 체크해야 합니다.

![ICMP 설정](/assets/images/posts/network-security/34.png)

* **TTL 분석:** Linux는 패킷 전송 시 기본 **TTL 64**로 시작하며 L3 장비(라우터)를 지날 때마다 1씩 감소합니다.
* 응답 패킷의 **`TTL=60`**은 L3 장비 **4개 (`UTM → R3 → R2 → R1`)**를 거쳤다는 의미이므로, 외부에서 `Mainserver`까지 정상 도달했음을 증명합니다.

![Ping 테스트 결과](/assets/images/posts/network-security/35.png)

### ② HTTP 접속 테스트
Kali에서 `curl -I http://200.200.200.1` 명령어로 `Webserver` 응답(`200 OK`)을 확인합니다.

![HTTP 테스트 결과](/assets/images/posts/network-security/36.png)

* **방화벽 로그 검증:** 방화벽 1번 룰에 의해 트래픽이 정상적으로 허용·전달된 기록을 확인할 수 있습니다.

![방화벽 로그](/assets/images/posts/network-security/37.png)

---

## 4. 3대 서버 (Web / DNS / Mail) 구축

### ① 인터넷 연결 및 SSH 원격 접속 준비
1. GNS3에서 `Mainserver`를 종료합니다.
2. VirtualBox 설정에서 **어댑터 2를 NAT**로 활성화합니다.
   * *주의: GNS3의 `Network adapters` 개수는 **1로 유지**해야 GNS3가 어댑터 2를 덮어쓰지 않습니다.*
3. 부팅 후 Netplan 설정에 `enp0s8` 인터페이스를 추가해 외부 인터넷을 연결합니다.

```bash
ip a
ls /etc/netplan/
sudo cp /etc/netplan/50-cloud-init.yaml ~/netplan.bak
sudo nano /etc/netplan/50-cloud-init.yaml
```

```yaml
# /etc/netplan/50-cloud-init.yaml 에 추가
    enp0s8:
      dhcp4: true
```

```bash
# SSH 서버 설치 후 VirtualBox 포트포워딩을 통해 Xshell로 접속
sudo apt update
sudo apt install -y openssh-server
```

### ② 패키지 일괄 설치 (Apache2, BIND9, Postfix, Dovecot)
```bash
sudo apt update
sudo apt install -y apache2 bind9 bind9utils dnsutils postfix dovecot-pop3d dovecot-imapd
```

### ③ DNS 서버 설정 (`BIND9`) *선택사항
**1) DNS 옵션 설정 (`/etc/bind/named.conf.options`)**

```bash
sudo tee /etc/bind/named.conf.options > /dev/null <<'EOF'
options {
    directory "/var/cache/bind";
    recursion no;              // 내 도메인만 응답 (오픈 리졸버 방지)
    allow-query { any; };
    listen-on { any; };
    listen-on-v6 { none; };
    dnssec-validation no;
};
EOF
```

**2) 도메인 존(Zone) 등록 (`/etc/bind/named.conf.local`)**
```bash
sudo tee -a /etc/bind/named.conf.local > /dev/null <<'EOF'
zone "lab.test" {
    type master;
    file "/etc/bind/db.lab.test";
};
EOF
```

**3) 존 파일 레코드 작성 (`/etc/bind/db.lab.test`)**
```bash
sudo tee /etc/bind/db.lab.test > /dev/null <<'EOF'
$TTL 86400
@   IN  SOA ns1.lab.test. admin.lab.test. (
        2026111801 ; serial
        3600       ; refresh
        1800       ; retry
        604800     ; expire
        86400 )    ; minimum
    IN  NS  ns1.lab.test.
    IN  MX  10 mail.lab.test.
ns1     IN  A   200.200.200.1
www     IN  A   200.200.200.1
mail    IN  A   200.200.200.1
EOF
```

**4) 문법 검사 및 적용**
```bash
sudo named-checkconf
sudo named-checkzone lab.test /etc/bind/db.lab.test    # OK 출력 시 정상
sudo systemctl restart named

# 로컬 질의 테스트
dig @127.0.0.1 www.lab.test +short                      # 예상 결과: 200.200.200.1
dig @127.0.0.1 lab.test MX +short                       # 예상 결과: 10 mail.lab.test.
```

### ④ 웹 서버 설정 (`Apache2`)
```bash
echo "<h1>MainServer - www.lab.test</h1>" | sudo tee /var/www/html/index.html
sudo systemctl restart apache2
curl http://localhost
```

### ⑤ 메일 서버 설정 (`Postfix` + `Dovecot`)
**1) SMTP (Postfix) 설정**
```bash
sudo postconf -e "myhostname = mail.lab.test"
sudo postconf -e "mydomain = lab.test"
sudo postconf -e 'myorigin = $mydomain'
sudo postconf -e 'mydestination = $myhostname, $mydomain, localhost.$mydomain, localhost'
sudo postconf -e "mynetworks = 127.0.0.0/8 172.16.0.0/24"
sudo postconf -e "inet_interfaces = all"
sudo postconf -e "inet_protocols = ipv4"
sudo postconf -e "home_mailbox = Maildir/"
echo "lab.test" | sudo tee /etc/mailname
sudo systemctl restart postfix
```

**2) POP3 / IMAP (Dovecot) 설정**
```bash
sudo sed -i 's|^mail_location = .*|mail_location = maildir:~/Maildir|' /etc/dovecot/conf.d/10-mail.conf
sudo sed -i 's|^#disable_plaintext_auth = yes|disable_plaintext_auth = no|' /etc/dovecot/conf.d/10-auth.conf
sudo systemctl restart dovecot
```

**3) 테스트 계정 생성 및 내부 송수신 검증**
```bash
sudo adduser user1
sudo adduser user2

printf "Subject: test\n\nhello from user1\n" | sendmail -f user1@lab.test user2@lab.test
sudo ls /home/user2/Maildir/new/          # 메일 파일이 생성되면 수신 성공
```

**4) 전체 서비스 포트 리스닝 최종 확인**
```bash
sudo ss -tulnp | grep -E ':(22|25|53|80|110|143)\b'
```

---

## 5. 방화벽 정책 추가 및 Kali 외부 검증

UTM 방화벽 NAT 및 룰셋에 **SMTP (`25`)**와 **DNS (`53`)**를 추가해 `Mainserver`로 연결합니다.

![방화벽 DNS/SMTP 추가](/assets/images/posts/network-security/38.png)

### ① Kali에서 DNS 질의 테스트
```bash
# www.lab.test의 A 레코드 질의 (방화벽에서 DNS를 Mainserver로 DNAT 처리)
dig @200.200.200.1 www.lab.test +short     # 200.200.200.1

# lab.test 도메인의 메일 서버(MX) 질의
dig @200.200.200.1 lab.test MX +short      # 10 mail.lab.test.
```

### ② Kali에서 메일 송신 테스트 (`SMTP - 25번 포트`)
`nc`를 이용해 `user2@lab.test`로 직접 메일을 발송합니다.

```text
nc 200.200.200.1 25
EHLO kali
MAIL FROM: <kali@kali.test>
RCPT TO: <user2@lab.test>
DATA
Subject: HI

hello user2
.
QUIT
```

![SMTP 발송 테스트](/assets/images/posts/network-security/39.png)

### ③ Kali에서 메일 수신 확인 (`POP3 - 110번 포트`)
```text
nc 200.200.200.1 110
USER user2
PASS (비밀번호)
LIST
RETR (메일 번호)
QUIT
```

![POP3 수신 테스트](/assets/images/posts/network-security/40.png)

---

## 6. DNS 동작 원리 및 핵심 요약

Kali의 `/etc/resolv.conf`에 `nameserver 200.200.200.1`을 등록하면 `Mainserver`의 DNS를 바라보게 됩니다.

1. **`/etc/bind/named.conf.local`**: `lab.test` 도메인 존 등록
2. **`/etc/bind/db.lab.test`**: 실제 IP 매핑 레코드 보관 (`www`, `mail` → `200.200.200.1`)
3. **트래픽 흐름**: 클라이언트가 `www.lab.test`로 접속 요청 → DNS가 `200.200.200.1` 응답 → UTM 방화벽의 **DNAT 정책**이 프로토콜/포트에 맞춰 실제 내부 서버(`Webserver` 또는 `Mainserver`)로 전달

> **핵심 요약**
> * **`nameserver` (`200.200.200.1`)**: 도메인 질의를 보낼 DNS 서버의 진입점
> * **존 `A` 레코드 (`200.200.200.1`)**: 질의 결과로 반환되는 실제 목적지 IP
> * 외부에서 내부 망으로 닿는 유일한 관문이 UTM이므로, 둘 다 **외부 인터페이스 IP(`200.200.200.1`)**가 들어갑니다.

---

## 7. IDS에서 Mainserver로 유입되는 공격 탐지하기


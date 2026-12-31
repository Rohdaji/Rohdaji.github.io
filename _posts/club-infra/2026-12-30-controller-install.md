---
title: '[OpenStack] 구축 1: 컨트롤러 환경 구성 (Caracal, Ubuntu 24.04)'
post_slug: controller-install
date: 2026-12-30 20:12:00 +0900
tags: []
---

### **OpenStack 버전 선택: 2024.1 Caracal**

**| 항목 | 버전 |**

**| --- | --- |**

**| OS | Ubuntu 24.04 LTS |**

**| OpenStack | 2024.1 (Caracal) |**

OpenStack은 Keystone, Nova, Neutron같은 여러 컴포넌트로 이루어져 있고, 서로 호환되는 버전을 묶어서 하나의 릴리즈로 배포한다. 

이번 구축에서는 2024.1 릴리즈인 Caracal을 사용했다.

Ubuntu 24.04는 기본 저장소에 Caracal 패키지를 제공한다. 그래서 저장소를 따로 추가하지 않고 `apt`로 바로 설치할 수 있다. 

**들어가기 전**

**1. `/etc/hosts` 고치기**

```plain
sudo nano /etc/hosts
```

`127.0.0.1 controller -> 10.10.20.10 controller`로 바꾸기

![](/assets/images/posts/20261230-203711.png)

**2. 인터넷과 이름 확인**

```plain
ping -c 2 controller
ping -c 2 google.com
```

![](/assets/images/posts/20261230-205110.png)

![](/assets/images/posts/20261230-205124.png)

**[공식 순서와 명령]**

## **1.NTP:** chrony를 깔고 `/etc/chrony/chrony.conf`파일 가장 밑에 allow 추가 및 확인

```plain
sudo apt install chrony
sudo nano /etc/chrony/chrony.conf  #맨 밑에 "allow 10.10.20.10/24" 추가  
sudo service chrony restart
chronyc sources  #^* 가 붙은 줄이 있다면 성공(^*가 붙은 서버와 시간을 맞추고 있음)
```

## **2. OpenStack 패키지**

Caracal은 Ubuntu 24.04 기본 저장소에 있으므로 클라이언트만 설치

```plain
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3-openstackclient
```

**Caracal이 맞는지 확인 : keystone은 `2:25.`nova-api는 `3:29.`**&#47196; 시작하면 Caracal이다.

```plain
openstack --version
apt policy keystone nova-api
```

![](/assets/images/posts/20261230-210736.png)

### **3. MariaDB**: `99-openstack.cnf`를 만들어 컨트롤러 IP를 적고, 재시작한 뒤 보안 스크립트 실행

```plain
sudo apt install mariadb-server python3-pymysql
sudo nano /etc/mysql/mariadb.conf.d/99-openstack.cnf
```

```plain
[mysqld]
bind-address = 10.10.20.10

default-storage-engine = innodb
innodb_file_per_table = on
max_connections = 4096
collation-server = utf8_general_ci
character-set-server = utf8
```

```plain
sudo service mysql restart
sudo mysql_secure_installation
```

마지막 명령은 질문을 여러개 하는데 다음 과 같이 대답하면된다.

| 질문 | 답 |
| Enter current password for root | **Enter** |
| Switch to unix_socket authentication | **n** |
| Change the root password | **y** →123456 |
| Remove anonymous users | **y** |
| Disallow root login remotely | **y** |
| Remove test database | **y** |
| Reload privilege tables now | **y** |

정상적으로 설치가 되었다면 다음과 같이 포트가 열려있을 것이고 간단하게 쿼리문을 날려 DB 확인이 가능하다

```plain
sudo ss -tlnp | grep 3306
```

![](/assets/images/posts/20261230-213309.png)

```plain
sudo mysql -e "SELECT user, host FROM mysql.user; SHOW DATABASES;"
```

![](/assets/images/posts/20261230-213736.png)

## **4. RabbitMQ**  

OpenStack 서비스끼리 "인스턴스 만들어줘" 같은 작업 메시지를 주고받는 우체국

```plain
sudo apt install rabbitmq-server
```

오픈스택 계정 만들기 - `Adding user "openstack" ...` 가 나오면 성공이다.

```plain
sudo rabbitmqctl add_user openstack 본인이 설정할 비밀번호
```

권한 허용하기 - `".*"` 세 개는 차례로 설정, 쓰기, 읽기를 전부 허용한다는 뜻이다.

```plain
sudo rabbitmqctl set_permissions openstack ".*" ".*" ".*"
```

설치가 되었는지 확인하기

```plain
 sudo rabbitmqctl list_users #사용자 목록에 openstack 이 있는지
sudo rabbitmqctl list_permissions #권한 목록의 openstack 줄에 .* 세 개가 있는지
systemctl is-active rabbitmq-server #마지막에 active가 나오는지 확인하기
```

## 5. Memcached

로그인 토큰을 잠깐 기억해 두는 저장소

```plain
sudo apt install memcached python3-memcache
sudo nano /etc/memcached.conf
```

```plain
파일에서 이 줄을 찾아 바꾸기
-l 127.0.0.1  →  -l 10.10.20.10
```

![](/assets/images/posts/20261230-215332.png)

```plain
sudo service memcached restart #재시작
```

```plain
systemctl is-active memcached #active
sudo ss -tlnp | grep 11211 #포트 열렸는지 확인
```

![](/assets/images/posts/20261230-215540.png)

## 6. etcd

서비스들이 공유하는 설정값이나 잠금 상태를 저장하는 곳이다.

```plain
sudo apt install etcd-server #설치
sudo nano /etc/default/etcd #설정 파일 수정
```

```plain
ETCD_NAME="controller"
ETCD_DATA_DIR="/var/lib/etcd"
ETCD_INITIAL_CLUSTER_STATE="new"
ETCD_INITIAL_CLUSTER_TOKEN="etcd-cluster-01"
ETCD_INITIAL_CLUSTER="controller=http://10.10.20.10:2380"
ETCD_INITIAL_ADVERTISE_PEER_URLS="http://10.10.20.10:2380"
ETCD_ADVERTISE_CLIENT_URLS="http://10.10.20.10:2379"
ETCD_LISTEN_PEER_URLS="http://0.0.0.0:2380"
ETCD_LISTEN_CLIENT_URLS="http://10.10.20.10:2379"
```

```plain
sudo systemctl enable etcd
sudo systemctl restart etcd
```

```plain
systemctl is-active etcd
sudo ss -tlnp | grep etcd
```

![](/assets/images/posts/20261230-220013.png)

## **전체 마지막 확인** 

```plain
systemctl is-active chrony mariadb rabbitmq-server memcached etcd
```

![](/assets/images/posts/20261230-220126.png)

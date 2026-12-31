---
title: '[OpenStack] 구축 2: Keystone 설치 (Caracal, Ubuntu 24.04)'
post_slug: openstack-keystone
date: 2026-12-31 12:44:00 +0900
tags: []
---

OpenStack 컴포넌트 설치 : Keystone

| 항목 | 버전 |

| OS | Ubuntu 24.04 LTS |

| OpenStack | 2024.1 (Caracal) |

| **Keystone (인증)** | **25.0.0** |

### **Keystone 이란?**

[https://docs.openstack.org/keystone/2024.1/install/keystone-install-rdo.html](https://docs.openstack.org/keystone/2024.1/install/keystone-install-rdo.html)

OpenStack의 인증과 권한을 담당하는 서비스다. 사용자가 로그인하면 신원을 확인하고 토큰을 발급한다. 다른 서비스는 요청이 들어올 때마다 이 토큰이 유효한지 Keystone에 확인한다. 

인스턴스를 생성하려는 일반사용자와 관리자를 포함해 오픈스택에 접근하는 모든 주체의 인증과 권한을 중앙에서 관리한다.

Keystone이 관리하는 대상은 크게 세 가지이다.

- 일반 사용자 및 관리자
    - Horizon이나 CLI로 접속하는 모든 계정
    - 누가 어떤 프로젝트에 속하는지 거기서 어떤 역할을 가지는지 판별해 토큰을 발급한다.
- 오픈스택 내부 서비스
    - 사람뿐만 아니라 컴포넌트끼리의 통신도 Keystone을 거친다.
- 서비스 카탈로그
    - 각 서비스의 API 엔드포인트 주소를 목록으로 관리한다. 로그인 시 Keystone이 토큰과 함께 이 카탈로그를 내려줘야, 클라이언트나 다른 서비스가 요청을 어디로 보낼지 알 수 있다.

모든 서비스가 Keystone에 의존하므로 가장 먼저 설치한다.

## 1. 데이터베이스 생성: Keystone이 사용할 DB와 계정 만들기

```plain
sudo mysql
```

```plain
#keystone이라는 DB 생성
CREATE DATABASE keystone;
#keystone DB 안의 모든 테이블(keystone.*)에 대해 모든 권한을 'keystone'@'localhost' 계정에게 부여하는데
#이때 계정의 비밀번호를 설정하면서 동시에 계정 생성
GRANT ALL PRIVILEGES ON keystone.* TO 'keystone'@'localhost' IDENTIFIED BY '새 비밀번호';
#동일한 권한을 'keystone'@'%'(모든 외부 IP) 계정에게도 부여 및 계정 생성
GRANT ALL PRIVILEGES ON keystone.* TO 'keystone'@'%' IDENTIFIED BY '새 비밀번호';
EXIT;
```

```plain
mysql -u keystone -p설정한 새 비밀번호
#목록에 keystone 있는지 확인
show databases;
```

## 2. Keystone 설치와 설정 : DB 주소와 토큰 방식 적기

```plain
sudo apt install keystone
sudo nano /etc/keystone/keystone.conf
```

파일에서 [database],[token]을 찾아 바꾸기

```plain
#[database]에 원래 있던 sqlite connection 줄은 지우거나 주석 처리
[database]
connection = mysql+pymysql://keystone:본인 계정 비밀번호@controller/keystone

[token]
#주석해제
provider = fernet 
```

## 3. DB 테이블 생성과 키 만들기

해당 명령어를 통해 conf 파일 속 설정에 따른 DB테이블을 생성한다. 이후 DB의 테이블을 확인하면 약 40개 정도 테이블이 들어간것을 확인할 수 있다.

```plain
sudo su -s /bin/sh -c "keystone-manage db_sync" keystone
```

```plain
sudo mysql -e "USE keystone; SHOW TABLES;"
```

![](/assets/images/posts/20261231-132537.png)

토큰과 자격 증명을 암호화할 키를 생성

```plain
sudo keystone-manage fernet_setup --keystone-user keystone --keystone-group keystone
sudo keystone-manage credential_setup --keystone-user keystone --keystone-group keystone
```

## 4. 관리자 계정과 접속 주소 등록

`keystone-manage bootstrap`은 텅 빈 Keystone DB에 오픈스택을 처음 굴리기 위한 최소한의 초기 세팅이다.

```plain
sudo keystone-manage bootstrap --bootstrap-password 새 ADMIN 비밀번호 입력 \
  --bootstrap-admin-url http://controller:5000/v3/ \
  --bootstrap-internal-url http://controller:5000/v3/ \
  --bootstrap-public-url http://controller:5000/v3/ \
  --bootstrap-region-id RegionOne
```

## 5. Apache 설정 : Keystone은 Apache 웹 서버 위에서 동작

가장 밑에 "ServerName controller" 추가 후 재시작

```plain
sudo nano /etc/apache2/apache2.conf
sudo service apache2 restart
```

포트가 정상적으로 열렸는지 확인

```plain
systemctl is-active apache2
sudo ss -tlnp | grep 5000 
```

## 6. 관리자 로그인 정보 설정

```plain
export OS_USERNAME=admin
export OS_PASSWORD=아까 설정한 admin 비밀번호 입력
export OS_PROJECT_NAME=admin
export OS_USER_DOMAIN_NAME=Default
export OS_PROJECT_DOMAIN_NAME=Default
export OS_AUTH_URL=http://controller:5000/v3
export OS_IDENTITY_API_VERSION=3
```

admin의 ID와 이름이 나오면 정상적으로 등록되었고, admin 계정으로 로그인도 성공되었다는 뜻이다.

```plain
openstack user list
openstack role assignment list --user admin --names 
```

![](/assets/images/posts/20261231-140003.png)

## 7. 프로젝트, 사용자, 역할 만들기

컴포넌트들이 쓸 공간과 일반 사용자를 만든다. Keystone은 **"누가(사용자) 어디에서(프로젝트) 무엇을 할 수 있는지(역할)"** 를 묶어서 권한을 관리한다.

**[서비스용 프로젝트]**

Glance, Nova, Neutron도 Keystone에 로그인할 계정이 필요하다. 그 계정들을 모아두는 프로젝트다.

```plain
openstack project create --domain default --description "Service Project" service
```

**[일반 사용자용 프로젝트와 계정]**

관리자 계정으로 모든 작업을 하면 위험하므로, 일반 작업용 프로젝트와 사용자를 따로 만든다.

```plain
#일반 사용자가 인스턴스 등을 만들 공간
openstack project create --domain default --description "Demo Project" myproject

#일반 사용자 생성, 비밀번호를 두 번 입력한다
openstack user create --domain default --password-prompt myuser

#역할 생성
openstack role create myrole

#myuser에게 myproject에서 사용할 myrole 역할 부여
openstack role add --project myproject --user myuser myrole
```

myuser라는 계정이 하나 추가되었고, 해당 계정에는 system 권한은 없는것을 확인할 수 있다.

```plain
openstack user list
openstack role assignment list --user myuser --names
```

![](/assets/images/posts/20261231-140031.png)

## 8. 동작 확인: 두 계정으로 토큰 발급받기

관리자와 일반 사용자가 각각 로그인해서 토큰을 받을 수 있는지 확인한다. 토큰이 나오면 Keystone이 정상적으로 동작하는 것이다.

```plain
# 6번에서 넣은 접속 주소와 비밀번호를 지운다
unset OS_AUTH_URL OS_PASSWORD

# admin으로 토큰 요청, admin 비밀번호 입력
openstack --os-auth-url http://controller:5000/v3 \
  --os-project-domain-name Default --os-user-domain-name Default \
  --os-project-name admin --os-username admin token issue

# myuser로 토큰 요청, myuser 비밀번호 입력
openstack --os-auth-url http://controller:5000/v3 \
  --os-project-domain-name Default --os-user-domain-name Default \
  --os-project-name myproject --os-username myuser token issue
```

## 9. 로그인 파일 만들기

터미널을 새로 열 때마다 `export`를 다시 입력해야 하므로, 로그인 정보를 파일로 저장해 두고 필요할 때 불러온다. 관리자용과 일반 사용자용을 따로 만들어 계정을 쉽게 바꿀 수 있다.

**[관리자용]**

```plain
nano ~/admin-openrc
```

```plain
export OS_PROJECT_DOMAIN_NAME=Default
export OS_USER_DOMAIN_NAME=Default
export OS_PROJECT_NAME=admin
export OS_USERNAME=admin
export OS_PASSWORD=설정한 ADMIN 비밀번호
export OS_AUTH_URL=http://controller:5000/v3
export OS_IDENTITY_API_VERSION=3
export OS_IMAGE_API_VERSION=2
```

**[일반 사용자용]**

```plain
nano ~/demo-openrc
```

```plain
export OS_PROJECT_DOMAIN_NAME=Default
export OS_USER_DOMAIN_NAME=Default
export OS_PROJECT_NAME=myproject
export OS_USERNAME=myuser
export OS_PASSWORD=DEMO_PASS
export OS_AUTH_URL=http://controller:5000/v3
export OS_IDENTITY_API_VERSION=3
export OS_IMAGE_API_VERSION=2
```

비밀번호 노출 위험때문에 본인만 파일을 읽을 수 있게 권한 줄이기

```plain
chmod 600 ~/admin-openrc ~/demo-openrc
```

**[관리자로 전환 후 user list 확인]**

admin, myuser가 보인다,

```plain
. ~/admin-openrc
openstack user list 
```

![](/assets/images/posts/20261231-141428.png)

**[일반 사용자로 전환 후 user list 확인]**

권한 문제로 403 에러

```plain
. ~/demo-openrc
openstack user list
```

![](/assets/images/posts/20261231-141526.png)

이후 다시 관리자 계정으로 돌려놓으면 Keystone 세팅은 끝이다.

```plain
. ~/admin-openrc
```

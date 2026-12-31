---
title: '[OpenStack] 구축 3: Glance설치 (Caracal, Ubuntu 24.04)'
post_slug: openstack-glance
date: 2026-12-31 14:48:00 +0900
tags: []
---

OpenStack 컴포넌트 설치 : Glance

### **Glance란?**

VM을 만들 때 쓰는 OS 이미지를 보관하고 꺼내주는 서비스이다. Nova가 VM을 만들 때 Glance에서 이미지를 받아간다. 

**[설치]**

## 1. 데이터베이스 생성 : Glance가 사용할 DB와 계정 만들기

```plain
sudo mysql
```

```plain
CREATE DATABASE glance;
GRANT ALL PRIVILEGES ON glance.* TO 'glance'@'localhost' IDENTIFIED BY 'GLANCE_DBPASS';
GRANT ALL PRIVILEGES ON glance.* TO 'glance'@'%' IDENTIFIED BY 'GLANCE_DBPASS';
EXIT;
```

```plain
mysql -u glance -p설정한 새 비밀번호
#목록에 glance 있는지 확인
show databases;
```

## 2. 관리자 인증 불러오기

```plain
. ~/admin-openrc
```

## 3. 사용자, 역할, 서비스 등록

keystone에 glance라는 이름의 서비스 전용 계정을 만들고,

해당 계정에 service 프로젝트 안에서 admin 권한을 부여한다. 

이후 keystone의 서비스 카탈로그에 이름은 `glance` 설명은 `OpenStack Image`, 타입은 `image` 인 서비스가 있다고 공식 등록한다.

```plain
openstack user create --domain default --password-prompt glance   # GLANCE_PASS 입력
openstack role add --project service --user glance admin          # 아무것도 안 나오면 정상
openstack service create --name glance --description "OpenStack Image" image
```

## 4. 엔드포인트 생성(다른 서비스가 Glance를 찾아오는 주소)

```plain
openstack endpoint create --region RegionOne image public http://controller:9292
openstack endpoint create --region RegionOne image internal http://controller:9292
openstack endpoint create --region RegionOne image admin http://controller:9292
```

여기까지가 기본 설정이고 이제 glance를 설치 및 설정을 해볼 것이다.

## 5. 패키지 설치

```plain
sudo apt install glance
```

## 6. 설정 파일 수정

ENDPOINT_ID 자리에 넣기 위해 public 엔드포인트의 ID를 복사해두기

```plain
openstack endpoint list --service image --interface public
sudo nano /etc/glance/glance-api.conf
```

아래 설정을 glance-api.conf 파일 맨 밑에 한번에 붙혀넣는다.

파일에 주석이 많아서 하나하나 찾아서 바꾸기 어려움(리눅스는 동일 설정이라도 마지막에 적힌 설정을 적용한다.)

```plain
[DEFAULT]
enabled_backends = fs:file

[database]
connection = mysql+pymysql://glance:등록한 glance 비밀번호@controller/glance

[keystone_authtoken]
www_authenticate_uri = http://controller:5000
auth_url = http://controller:5000
memcached_servers = controller:11211
auth_type = password
project_domain_name = Default
user_domain_name = Default
project_name = service
username = glance
password = 등록한 glance 비밀번호

[paste_deploy]
flavor = keystone

[glance_store]
default_backend = fs

[fs]
filesystem_store_datadir = /var/lib/glance/images/

[oslo_limit]
auth_url = http://controller:5000
auth_type = password
user_domain_id = default
username = glance
system_scope = all
password = 등록한 glance 비밀번호
endpoint_id = 복사해둔 엔드포인트 ID
region_name = RegionOne
```

## 7. glance 계정 권한 부여

glance 계정에 시스템 전체 읽기 권한을 준다. Keystone에 등록된 용량 제한 정보를 읽을 때 쓴다.

```plain
openstack role add --user glance --user-domain Default --system all reader
```

## 8. DB테이블 생성 후 glance 재시작

해당 명령어를 통해 conf 파일 속 설정에 따른 DB테이블을 생성한다. 이후 DB의 테이블을 확인하면 약 20개 정도 테이블이 들어간것을 확인할 수 있다.

```plain
sudo su -s /bin/sh -c "glance-manage db_sync" glance
```

```plain
sudo mysql -e "USE glance; SHOW TABLES;"
```

![](/assets/images/posts/20261231-164801.png)

```plain
sudo service glance-api restart
systemctl is-active glance-api
```

**[확인]**

설치를 마쳤다면, 테스트용 초소형 리눅스 이미지인 CirrOS를 Glance에 올려, 이미지 등록과 조회가 정상적으로 되는지 확인한다.

## 1. 관리자 인증 불러오기

admin 계정 정보를 현재 터미널에 불러온다. 맨 앞의 `.`은 파일 내용을 지금 터미널에 적용하라는 뜻이다.

```plain
. ~/admin-openrc
```

## 2. 테스트 이미지 다운로드

CirrOS 이미지 파일을 현재 폴더에 내려받는다.

```plain
wget http://download.cirros-cloud.net/0.4.0/cirros-0.4.0-x86_64-disk.img
```

## 3. Glance에 이미지 업로드

```plain
glance image-create --name "cirros" \
  --file cirros-0.4.0-x86_64-disk.img \
  --disk-format qcow2 --container-format bare \
  --visibility=public
```

## 4. 이미지 목록 확인

```plain
glance image-list
```

![](/assets/images/posts/20261231-165506.png)

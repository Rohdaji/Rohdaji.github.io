---
title: '[OpenStack] Controller 설치 가이드 1'
post_slug: controller-install
date: 2026-12-30 20:12:00 +0900
tags: []
---

### **OpenStack 버전 선택: 2024.1 Caracal**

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

**3. 업데이트와 클라이언트 설치**

```plain
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3-openstackclient
```

**4. Caracal이 맞는지 확인**

**keystone은 `2:25.`nova-api는 `3:29.`**&#47196; 시작하면 Caracal이다.

```plain
openstack --version
apt policy keystone nova-api
```

![](/assets/images/posts/20261230-210736.png)

**[공식 순서와 명령]**

**1.NTP:** chrony를 깔고 `/etc/chrony/chrony.conf`파일 가장 밑에 allow 추가 및 확인

```plain
sudo apt install chrony
sudo nano /etc/chrony/chrony.conf  #맨 밑에 "allow 10.10.20.10/24" 추가  
sudo service chrony restart
chronyc sources  #^* 가 붙은 줄이 있다면 성공(^*가 붙은 서버와 시간을 맞추고 있음)
```

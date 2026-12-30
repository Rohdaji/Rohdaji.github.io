---
title: '[OpenStack] Controller install 1'
post_slug: controller-install
date: 2026-12-30 20:12:00 +0900
tags: []
---

### **OpenStack 버전 선택: 2024.1 Caracal**

OpenStack은 Keystone, Nova, Neutron같은 여러 컴포넌트로 이루어져 있고, 서로 호환되는 버전을 묶어서 하나의 릴리즈로 배포한다. 

이번 구축에서는 2024.1 릴리즈인 Caracal을 사용했다.

Ubuntu 24.04는 기본 저장소에 Caracal 패키지를 제공한다. 그래서 저장소를 따로 추가하지 않고 `apt`로 바로 설치할 수 있다. 

**들어가기 전**

**1./etc/hosts 고치기**

```plain
sudo nano /etc/hosts
```

`127.0.0.1 controller` 줄을 지우고 다음과 같이 맞추기

![](/assets/images/posts/20261230-203711.png)

2.인터넷과 이름 확인

```plain
ping -c 2 controller
ping -c 2 google.com
```

**공식 순서와 명령**

**1.NTP:** chrony를 깔고 `/etc/chrony/chrony.conf`에 allow로 관리망을 적은 뒤 재시작

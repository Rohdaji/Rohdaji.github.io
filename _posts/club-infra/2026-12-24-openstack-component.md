---
title: '[openstack] 오픈스택 노드별 구성 요소 정리, 컨트롤러 컴퓨트, 스토리지'
post_slug: openstack-component
date: 2026-12-24 16:00:00 +0900
tags: []
---

## 1. Controller

지원 서비스 : Maria DB, Rabbit MQ

- **Keystone** : 사용자 인증, 권한 부여, API 접근 제어 등을 관리하는 서비
- **Nova** : VM 인스턴스를 생성, 관리, 배포하는 컴퓨팅 자원 관리 서비스
- **Neutron** : 네트워크 연결 관리, 가상 네트워크, 서브넷, 라우터 등을 구성하는 서비스
- **Placement** : 클라우드 자원의 효율적 할당 및 관리 최적화를 위한 서비스
- **Glance** : VM 이미지를 저장하고 관리하는 서비스
- **Horizon** : OpenStack의 서비스를 웹 기반 GUI로 관리할 수 있게 해주는 대시보드 서비스

## 2. Compute

지원 서비스 : KVM

- **Nova :** VM 인스턴스를 생성, 관리, 배포하는 컴퓨팅 자원 관리 서비스
- **Neutron :** 네트워크 연결 관리, 가상 네트워크, 서브넷, 라우터 등을 구성하는 서비스

## 3. Stroage

지원 서비스 iSCSI

- **Cinder :** VM에 블록 스토리지를 제공하고 관리하는 서비스
